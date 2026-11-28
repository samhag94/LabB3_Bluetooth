/**
 * Minimal implementation of the Polar Measurement Data (PMD) BLE protocol,
 * enough to stream accelerometer and gyroscope data from a Polar Verity Sense.
 *
 * Reference: Polar BLE SDK documentation, "Polar Measurement Data specification"
 * https://github.com/polarofficial/polar-ble-sdk/tree/master/technical_documentation
 *
 * All functions here are pure (bytes in, values out) so they can be unit tested without a phone.
 */

export const PMD_SERVICE = 'fb005c80-02e7-f387-1cad-8acd2d8df0c8';
export const PMD_CONTROL_POINT = 'fb005c81-02e7-f387-1cad-8acd2d8df0c8';
export const PMD_DATA = 'fb005c82-02e7-f387-1cad-8acd2d8df0c8';

export enum MeasurementType {
  Acc = 0x02,
  Gyro = 0x05,
}

export enum OpCode {
  GetSettings = 0x01,
  Start = 0x02,
  Stop = 0x03,
}

export enum SettingType {
  SampleRate = 0x00,
  Resolution = 0x01,
  Range = 0x02,
  RangeMilliunit = 0x03,
  Channels = 0x04,
  Factor = 0x05,
}

const SETTING_FIELD_SIZE: Record<number, number> = {
  [SettingType.SampleRate]: 2,
  [SettingType.Resolution]: 2,
  [SettingType.Range]: 2,
  [SettingType.RangeMilliunit]: 4,
  [SettingType.Channels]: 1,
  [SettingType.Factor]: 4,
};

const ERROR_TEXT: Record<number, string> = {
  1: 'invalid op code',
  2: 'invalid measurement type',
  3: 'not supported',
  4: 'invalid length',
  5: 'invalid parameter',
  6: 'already in state',
  7: 'invalid resolution',
  8: 'invalid sample rate',
  9: 'invalid range',
  10: 'invalid MTU',
  11: 'invalid number of channels',
  12: 'invalid state',
  13: 'device in charger',
};

/** Error code 6 ("already in state") means the stream is already running, which is fine. */
export const ALREADY_IN_STATE = 6;

export type SettingsMap = Partial<Record<SettingType, number[]>>;

export interface ControlPointResponse {
  opCode: number;
  measurementType: number;
  errorCode: number;
  parameters: Uint8Array;
}

export interface PmdSample {
  /** Seconds, on the sensor's clock. */
  t: number;
  x: number;
  y: number;
  z: number;
}

export function errorText(code: number): string {
  return ERROR_TEXT[code] ?? `error ${code}`;
}

export function buildGetSettingsCommand(type: MeasurementType): number[] {
  return [OpCode.GetSettings, type];
}

export function buildStopCommand(type: MeasurementType): number[] {
  return [OpCode.Stop, type];
}

/** Build a start command from the settings we chose. FACTOR is read-only and never sent. */
export function buildStartCommand(type: MeasurementType, settings: SettingsMap): number[] {
  const bytes: number[] = [OpCode.Start, type];
  (Object.keys(settings) as unknown as string[])
    .map(Number)
    .filter((key) => key !== SettingType.Factor && SETTING_FIELD_SIZE[key] !== undefined)
    .sort((a, b) => a - b)
    .forEach((key) => {
      const value = settings[key as SettingType]?.[0];
      if (value === undefined) return;
      bytes.push(key, 1, ...uintToBytes(value, SETTING_FIELD_SIZE[key]));
    });
  return bytes;
}

/** Pick one value per setting from what the sensor says it supports. */
export function chooseSettings(available: SettingsMap, preferredSampleRate: number): SettingsMap {
  const chosen: SettingsMap = {};
  for (const key of Object.keys(available).map(Number) as SettingType[]) {
    const values = available[key];
    if (!values || values.length === 0 || key === SettingType.Factor) continue;
    if (key === SettingType.SampleRate) {
      chosen[key] = [values.includes(preferredSampleRate) ? preferredSampleRate : Math.min(...values)];
    } else if (key === SettingType.Range || key === SettingType.RangeMilliunit) {
      chosen[key] = [Math.max(...values)]; // biggest range so fast movements do not clip
    } else {
      chosen[key] = [Math.max(...values)];
    }
  }
  return chosen;
}

/** Parse a response that arrives as an indication on the control point. */
export function parseControlPointResponse(data: Uint8Array): ControlPointResponse | null {
  if (data.length < 4 || data[0] !== 0xf0) return null;
  return {
    opCode: data[1],
    measurementType: data[2],
    errorCode: data[3],
    // byte 4 is the "more frames" flag; parameters start after it.
    parameters: data.length > 5 ? data.slice(5) : new Uint8Array(0),
  };
}

/** Parse a list of settings: [type, count, value * count] repeated. */
export function parseSettings(data: Uint8Array): SettingsMap {
  const result: SettingsMap = {};
  let i = 0;
  while (i + 2 <= data.length) {
    const type = data[i] as SettingType;
    const count = data[i + 1];
    const size = SETTING_FIELD_SIZE[type];
    i += 2;
    if (size === undefined || i + count * size > data.length) break;
    const values: number[] = [];
    for (let k = 0; k < count; k++) {
      values.push(type === SettingType.Factor ? readFloat32(data, i) : readUint(data, i, size));
      i += size;
    }
    result[type] = values;
  }
  return result;
}

export interface FrameFormat {
  /** Bits per value, from the RESOLUTION setting (usually 16). */
  resolution: number;
  /** Number of axes (3). */
  channels: number;
  /** Multiply raw values by this to get mG (acc) or deg/s (gyro). */
  factor: number;
  /** Hz, used to spread timestamps over the samples in a frame. */
  sampleRate: number;
}

/**
 * Parse one notification from the PMD data characteristic.
 * Layout: [measurement type][timestamp uint64 ns][frame type][payload...]
 * The timestamp belongs to the LAST sample in the frame.
 */
export function parseDataFrame(data: Uint8Array, format: FrameFormat): { type: number; samples: PmdSample[] } {
  if (data.length < 10) return { type: -1, samples: [] };
  const type = data[0];
  const timestampS = readUint64AsNumber(data, 1) / 1e9;
  const frameType = data[9];
  const payload = data.slice(10);
  const compressed = (frameType & 0x80) !== 0;
  const values = compressed
    ? parseDeltaFrame(payload, format.channels, format.resolution)
    : parseRawFrame(payload, format.channels, Math.ceil(format.resolution / 8));

  const n = values.length;
  const samples = values.map((v, i) => ({
    t: timestampS - (n - 1 - i) / format.sampleRate,
    x: v[0] * format.factor,
    y: v[1] * format.factor,
    z: v[2] * format.factor,
  }));
  return { type, samples };
}

/** Uncompressed frame: channel values packed one after another, signed little endian. */
export function parseRawFrame(payload: Uint8Array, channels: number, bytesPerValue: number): number[][] {
  const out: number[][] = [];
  const step = channels * bytesPerValue;
  for (let i = 0; i + step <= payload.length; i += step) {
    const sample: number[] = [];
    for (let c = 0; c < channels; c++) sample.push(readInt(payload, i + c * bytesPerValue, bytesPerValue));
    out.push(sample);
  }
  return out;
}

/**
 * Delta compressed frame:
 *   reference sample: channels * signed values of `resolution` bits (byte aligned)
 *   then blocks of: [delta bit width][sample count][bit packed deltas, LSB first]
 * Each sample = previous sample + delta. The reference sample is the first sample.
 */
export function parseDeltaFrame(payload: Uint8Array, channels: number, resolution: number): number[][] {
  const bytesPerValue = Math.ceil(resolution / 8);
  let offset = channels * bytesPerValue;
  if (payload.length < offset) return [];
  let previous: number[] = [];
  for (let c = 0; c < channels; c++) previous.push(readInt(payload, c * bytesPerValue, bytesPerValue));
  const out: number[][] = [previous];

  while (offset + 2 <= payload.length) {
    const deltaBits = payload[offset];
    const count = payload[offset + 1];
    offset += 2;
    const byteLength = Math.ceil((deltaBits * count * channels) / 8);
    if (deltaBits === 0 || offset + byteLength > payload.length) break;
    let bitPos = offset * 8;
    for (let s = 0; s < count; s++) {
      const next: number[] = [];
      for (let c = 0; c < channels; c++) {
        next.push(previous[c] + readSignedBits(payload, bitPos, deltaBits));
        bitPos += deltaBits;
      }
      out.push(next);
      previous = next;
    }
    offset += byteLength;
  }
  return out;
}

// ---- byte helpers ----

function readSignedBits(data: Uint8Array, bitPos: number, bits: number): number {
  let value = 0;
  for (let b = 0; b < bits; b++) {
    const pos = bitPos + b;
    if ((data[pos >> 3] >> (pos & 7)) & 1) value |= 1 << b;
  }
  const signBit = 1 << (bits - 1);
  return value & signBit ? value - (1 << bits) : value;
}

function readUint(data: Uint8Array, offset: number, size: number): number {
  let value = 0;
  for (let i = size - 1; i >= 0; i--) value = value * 256 + data[offset + i];
  return value;
}

function readInt(data: Uint8Array, offset: number, size: number): number {
  const value = readUint(data, offset, size);
  const max = 2 ** (size * 8);
  return value >= max / 2 ? value - max : value;
}

function readUint64AsNumber(data: Uint8Array, offset: number): number {
  return readUint(data, offset + 4, 4) * 2 ** 32 + readUint(data, offset, 4);
}

function readFloat32(data: Uint8Array, offset: number): number {
  const view = new DataView(data.buffer, data.byteOffset + offset, 4);
  return view.getFloat32(0, true);
}

function uintToBytes(value: number, size: number): number[] {
  const bytes: number[] = [];
  let v = value;
  for (let i = 0; i < size; i++) {
    bytes.push(v & 0xff);
    v = Math.floor(v / 256);
  }
  return bytes;
}
