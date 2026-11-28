# Test report

Fill in the device tests as you run them. Update the status in REQS.md afterwards.

## 1. Test environment
| Item | Value |
|---|---|
| Phone model / OS | _fill in_ |
| Polar sensor / firmware | _fill in (e.g. Polar Verity Sense, FW x.y)_ |
| App build | development build, commit _hash_ |
| Expo SDK | 58 |
| Config | ewmaAlpha = 0.15, fusionAlpha = 0.04, internal 50 Hz, Polar 52 Hz |

## 2. Automated checks (no phone needed)
Run: `npm run typecheck` and `npm test` (`tests/logic.test.ts`).

| Date | Check | Result |
|---|---|---|
| 2026-11-28 | TypeScript strict type check | ✅ pass |
| 2026-11-28 | base64 encode/decode round trip (0–7 bytes, compared with Node) | ✅ pass |
| 2026-11-28 | Simulated slow 0→90→0 (10 s, 50 Hz, no noise): alg1 and alg2 ≈ 90° at the top | ✅ pass |
| 2026-11-28 | Simulated slow motion, max error alg2 vs truth | ✅ 2.5° (from the first ~3° where the gyro axis is unknown) |
| 2026-11-28 | Simulated with ±0.05 g noise: mean abs error | ✅ alg1 2.0°, alg2 0.2° |
| 2026-11-28 | Simulated fast motion (1 s): peak value | alg1 84° (lags), alg2 90° |
| 2026-11-28 | Gyro sign flipped on purpose: alg2 error | 26° → confirms the sign matters (see `Config.*GyroSign`) |
| 2026-11-28 | PMD delta frame decoding (own encoder → parser) | ✅ pass |
| 2026-11-28 | PMD frame timestamps (last sample = header time, 1/52 s spacing) | ✅ pass |
| 2026-11-28 | PMD settings parse, start command build, FACTOR float parse | ✅ pass |

Note: the PMD tests check the parser against our own understanding of the format. They must be confirmed with a
real Polar sensor (T-P2 below).

## 3. Manual tests on device
| ID | Scenario / step | Expected | Result | Notes |
|---|---|---|---|---|
| T-I1 | US-1 slow, phone | 0→~90→0, both curves | | |
| T-I2 | US-2 fast, phone | alg2 follows better than alg1 | | |
| T-I3 | Hold phone at 90° for 10 s | alg2 does not drift | | |
| T-I4 | Stop → Export CSV | share sheet opens, file opens in Excel | | |
| T-B1 | Scan with other BLE devices around | only "Polar…" devices listed | | |
| T-B2 | Connect to Polar | Home shows "Connected to …" | | |
| T-P1 | Start Polar measurement | values change within ~1 s | | |
| T-P2 | Polar: hold still at 0° then 90° | alg1 ≈ 0° / ≈ 90° (verifies mG scaling) | | |
| T-P3 | Polar slow 0→90→0 | alg1 and alg2 agree, alg2 smoother | | if alg2 goes the wrong way, set `polarGyroSign = -1` |
| T-P4 | Polar fast | alg2 follows better | | |
| T-E1 | Bluetooth off → scan | alert | | |
| T-E2 | Sensor off during measurement | "Polar sensor disconnected" alert, data saved | | |
| T-E3 | Deny Bluetooth permission | alert | | |
| T-H1 | History list shows saved measurements | newest first | | |
| T-H2 | Open old measurement → Export | correct CSV | | |
| T-H3 | Long-press → delete | removed after confirm | | |

## 4. Measurements for the presentation
| File | Sensor | Motion | Duration | Peak alg1 | Peak alg2 |
|---|---|---|---|---|---|
| | Phone | slow | | | |
| | Phone | fast | | | |
| | Polar | slow | | | |
| | Polar | fast | | | |

Excel: Data → From Text/CSV → select file → Load. Select the three columns → Insert → Scatter with straight lines.
X = `time_s`, series = `elevation_alg1_deg` (blue) and `elevation_alg2_deg` (orange). Title: sensor + speed.
If everything ends up in one column, set `Config.csvSeparator = ';'` or choose comma as delimiter in the import dialog.

## 5. Filter tuning log
| Date | α₁ (EWMA) | α₂ (complementary) | Observation |
|---|---|---|---|
| 2026-11-28 | 0.15 | 0.04 | start values, simulated only |

## 6. Known limitations
- No background recording (option O-3 not chosen).
- Polar FACTOR/scaling and gyro sign must be confirmed on the real sensor (T-P2, T-P3).
- Elevation is measured relative to the start pose; if the arm is not hanging still at start, 0° is wrong.
