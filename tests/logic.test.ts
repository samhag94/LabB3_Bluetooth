// Run with: npx tsx tests/logic.test.ts   (pure logic only, no phone needed)
import { AngleProcessor } from '../src/processing/AngleProcessor';
import { parseDeltaFrame, parseDataFrame, buildStartCommand, parseSettings, chooseSettings, parseControlPointResponse, SettingType } from '../src/sensors/polar/PmdProtocol';
import { base64ToBytes, bytesToBase64 } from '../src/utils/base64';
let fails = 0; const check = (name: string, ok: boolean, info: unknown = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + name, ok ? '' : info); if (!ok) fails++; };

// base64 roundtrip
const bytes = [0, 1, 2, 250, 255, 128, 7];
for (let n = 0; n <= bytes.length; n++) { const b = bytes.slice(0, n); check(`b64 ${n}`, JSON.stringify(Array.from(base64ToBytes(bytesToBase64(b)))) === JSON.stringify(b)); }
check('b64 node', bytesToBase64(bytes) === Buffer.from(bytes).toString('base64'));

// simulate abduction 0->90->0 over 10s, sensor y along arm, rotation about x axis, phone convention (reads +g "up")
function simulate(proc: AngleProcessor, dur: number, fs: number, noise = 0) {
  const out: { t: number; truth: number; a1: number; a2: number }[] = [];
  for (let i = 0; i < 25; i++) proc.addAccelerometer({ t: i / fs, x: 0, y: 1, z: 0 });
  const t0 = 25 / fs;
  let prev = 0;
  for (let i = 0; i <= dur * fs; i++) {
    const tt = i / fs; const th = (Math.PI / 2) * Math.sin(Math.PI * tt / dur);
    const w = (th - prev) * fs; prev = th; // rad/s about x
    proc.addGyroscope({ t: t0 + tt, x: w, y: 0, z: 0 });
    // device rotated by th about x: gravity reading (up vector in device frame) = R^T * (0,1,0)
    const n = () => (Math.random() - 0.5) * noise;
    const r = proc.addAccelerometer({ t: t0 + tt, x: 0 + n(), y: Math.cos(th) + n(), z: -Math.sin(th) + n() });
    if (r) out.push({ t: r.t, truth: th * 180 / Math.PI, a1: r.alg1, a2: r.alg2 });
  }
  return out;
}
const opts = { ewmaAlpha: 0.15, fusionAlpha: 0.04, calibrationSamples: 25, gyroSign: 1 };
const res = simulate(new AngleProcessor(opts), 10, 50);
const mid = res[Math.floor(res.length / 2)];
check('alg1 ~90 at middle', Math.abs(mid.a1 - 90) < 3, mid);
check('alg2 ~90 at middle', Math.abs(mid.a2 - 90) < 3, mid);
const maxErr2 = Math.max(...res.map(r => Math.abs(r.a2 - r.truth)));
check('alg2 tracks truth (no noise)', maxErr2 < 3, maxErr2);
// with noise, alg2 should be smoother than raw-ish alg1? check alg2 error small
const resN = simulate(new AngleProcessor(opts), 10, 50, 0.1);
const err1 = resN.reduce((s, r) => s + Math.abs(r.a1 - r.truth), 0) / resN.length;
const err2 = resN.reduce((s, r) => s + Math.abs(r.a2 - r.truth), 0) / resN.length;
console.log('mean abs error with noise: alg1', err1.toFixed(2), 'alg2', err2.toFixed(2));
check('alg2 better than alg1 with noise', err2 < err1);
// wrong gyro sign should make alg2 worse
const resW = simulate(new AngleProcessor({ ...opts, gyroSign: -1 }), 10, 50);
const maxErrW = Math.max(...resW.map(r => Math.abs(r.a2 - r.truth)));
console.log('max err with flipped gyro sign', maxErrW.toFixed(1));
// iOS-like flipped accel + same gyro -> should be wrong (validates platform flip need)
// Fast motion 1s
const fast = simulate(new AngleProcessor(opts), 1, 50);
console.log('fast: max truth', Math.max(...fast.map(r=>r.truth)).toFixed(1), 'max alg1', Math.max(...fast.map(r=>r.a1)).toFixed(1), 'max alg2', Math.max(...fast.map(r=>r.a2)).toFixed(1));

// Delta frame encoder for testing
function encodeDelta(samples: number[][], deltaBits: number): Uint8Array {
  const out: number[] = [];
  for (const v of samples[0]) out.push(v & 0xff, (v >> 8) & 0xff);
  const rest = samples.slice(1);
  out.push(deltaBits, rest.length);
  const bits: number[] = [];
  let prev = samples[0];
  for (const s of rest) { for (let c = 0; c < 3; c++) { let d = s[c] - prev[c]; if (d < 0) d += 1 << deltaBits; for (let b = 0; b < deltaBits; b++) bits.push((d >> b) & 1); } prev = s; }
  for (let i = 0; i < bits.length; i += 8) { let byte = 0; for (let b = 0; b < 8 && i + b < bits.length; b++) byte |= bits[i + b] << b; out.push(byte); }
  return Uint8Array.from(out);
}
const samples = [[1000, -20, 980], [1003, -25, 970], [990, -18, 985], [995, -30, 1000]];
const decoded = parseDeltaFrame(encodeDelta(samples, 6), 3, 16);
check('delta decode', JSON.stringify(decoded) === JSON.stringify(samples), decoded);
// full frame
const ts = 599_000_000_000_000_000n;
const hdr = [0x02]; for (let i = 0; i < 8; i++) hdr.push(Number((ts >> BigInt(8 * i)) & 0xffn)); hdr.push(0x80);
const frame = Uint8Array.from([...hdr, ...encodeDelta(samples, 6)]);
const pf = parseDataFrame(frame, { resolution: 16, channels: 3, factor: 1, sampleRate: 52 });
check('frame type', pf.type === 2);
check('frame last ts', Math.abs(pf.samples[3].t - 599_000_000) < 1e-3, pf.samples[3].t);
check('frame spacing', Math.abs(pf.samples[3].t - pf.samples[2].t - 1 / 52) < 1e-4);
// settings
const settingsBytes = Uint8Array.from([0x00, 0x01, 52, 0, 0x01, 0x01, 16, 0, 0x02, 0x03, 2, 0, 4, 0, 8, 0, 0x04, 0x01, 3]);
const parsed = parseSettings(settingsBytes);
check('settings parse', JSON.stringify(parsed) === JSON.stringify({ 0: [52], 1: [16], 2: [2, 4, 8], 4: [3] }), parsed);
const chosen = chooseSettings(parsed, 52);
const cmd = buildStartCommand(2, chosen);
check('start cmd', JSON.stringify(cmd) === JSON.stringify([2, 2, 0, 1, 52, 0, 1, 1, 16, 0, 2, 1, 8, 0, 4, 1, 3]), cmd);
const f = new Uint8Array(4); new DataView(f.buffer).setFloat32(0, 0.0610352, true);
const startResp = parseControlPointResponse(Uint8Array.from([0xf0, 0x02, 0x05, 0x00, 0x00, SettingType.Factor, 1, ...f]))!;
check('factor parse', Math.abs((parseSettings(startResp.parameters)[SettingType.Factor]![0]) - 0.0610352) < 1e-6);
console.log(fails === 0 ? 'ALL PASS' : `${fails} FAILED`);
