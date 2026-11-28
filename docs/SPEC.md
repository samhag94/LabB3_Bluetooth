# Technical specification

## 1. Architecture (MVVM)

```
 View (src/views)            ViewModel (src/viewmodels)        Model (classes, no React)
 ─────────────────           ──────────────────────────        ─────────────────────────────────────
 HomeScreen        ───────▶  useHomeViewModel        ───────▶  appState (Store), BleService
 ScanScreen        ───────▶  useScanViewModel        ───────▶  BleService
 MeasurementScreen ───────▶  useMeasurementViewModel ───────▶  MeasurementSession
                                                                 ├─ SensorSource (Internal | Polar)
                                                                 ├─ AngleProcessor
                                                                 └─ RecordingRepository, CsvExporter
 HistoryScreen     ───────▶  useHistoryViewModel     ───────▶  RecordingRepository
 RecordingScreen   ───────▶  useRecordingViewModel   ───────▶  RecordingRepository, CsvExporter
```

- Views only render and forward taps. View models hold screen state and turn errors into `Alert`s.
- `SensorSource` is the seam between "where data comes from" and "what we do with it" (lab hint).
- `appState` is a tiny observable store (`src/state/Store.ts`) for state shared between screens:
  selected sensor and Polar connection status.

## 2. Data flow during a measurement

```
SensorSource ──acc (g), gyro (rad/s)──▶ AngleProcessor ──AngleSample{t, alg1, alg2}──▶ MeasurementSession.samples
                                                                                          │ every 100 ms
                                                                                          ▼
                                                                      useMeasurementViewModel → LineChart
on Stop: samples → RecordingRepository.save()  ·  Export → CsvExporter → share sheet
```

Phases: `starting → calibrating → recording → stopped` (or `failed`).

## 3. Algorithms (`src/processing/AngleProcessor.ts`)

### Reference (calibration)
The first `Config.calibrationSamples` (25) accelerometer samples, taken while the arm hangs still, are averaged
into the reference gravity vector **g₀**. This defines 0°.

### Elevation from the accelerometer
θ_acc(n) = angle(g₀, a(n)) = atan2(|g₀ × a|, g₀ · a)

Because this is the angle between two vectors in the sensor's own frame, it does not depend on how the phone
or sensor is oriented on the arm, and it works for both devices without choosing an axis.

### Algorithm 1 – EWMA
y₁(n) = α₁·θ_acc(n) + (1 − α₁)·y₁(n − 1), α₁ = `Config.ewmaAlpha` (0.15)

### Algorithm 2 – complementary filter
x₂(n) = y₂(n − 1) + θ̇_gyro·Δt
y₂(n) = α₂·θ_acc(n) + (1 − α₂)·x₂(n), α₂ = `Config.fusionAlpha` (0.04)

θ̇_gyro is the part of the gyroscope rate that changes the elevation. The measured gravity vector turns with
−ω when the sensor turns with ω, so with the rotation axis **n** = normalize(g₀ × a):
θ̇_gyro = −(ω · n). Below ~3° the axis is undefined, so the last known axis is kept (smoothed 80/20).
`Config.internalGyroSign` / `Config.polarGyroSign` can flip the sign if a device uses another convention.

### Platform convention
expo-sensors gives Android accelerometer values as +1 g "up" (phone face up: z = +1) and iOS values as −1 g.
`InternalSensorSource` multiplies iOS values by −1 so that the gyroscope relation above holds on both platforms.

### Tuning α
- α₁ larger → faster but noisier; smaller → smoother but lags (visible in the 1 s motion).
- α₂ larger → follows the accelerometer (noisy, affected by arm acceleration); smaller → follows the gyroscope (smooth, drifts).
Tune during testing and record the chosen values in TEST_REPORT.md.

## 4. Bluetooth (`src/ble/BleService.ts`)
- Android 12+: requests `BLUETOOTH_SCAN` + `BLUETOOTH_CONNECT` (with `neverForLocation`); older Android: `ACCESS_FINE_LOCATION`.
- Checks the adapter is `PoweredOn`, otherwise throws a message for the user.
- Scan runs 10 s; a device is listed only if its name starts with `Polar` (requirement D-1).
- Connect: `connectToDevice(id, { requestMTU: 232, timeout: 15000 })`, then discover services.
- `onDisconnected` → app state reset + alert "Polar sensor disconnected" (requirement D-3).
- The native module is `require`d lazily so the app still starts in Expo Go.

## 5. Polar PMD protocol (`src/sensors/polar/PmdProtocol.ts`)
| | UUID |
|---|---|
| PMD service | `FB005C80-02E7-F387-1CAD-8ACD2D8DF0C8` |
| Control point (write + indicate) | `FB005C81-…` |
| Data (notify) | `FB005C82-…` |

Start sequence per stream (ACC = 0x02, GYRO = 0x05):
1. Enable notifications on control point and data.
2. Write `[0x01, type]` (get settings) → response `[0xF0, 0x01, type, error, more, settings…]`.
3. Choose: sample rate 52 Hz if available, largest range, largest resolution, channels.
4. Write `[0x02, type, (settingType, 1, value LE)…]` → response may contain FACTOR (float32).
5. Stop: `[0x03, type]`.

Settings: 0 sample rate (u16), 1 resolution (u16), 2 range (u16), 3 range milliunit (u32), 4 channels (u8), 5 factor (f32).

Data frame: `[type][timestamp u64 ns, last sample][frame type][payload]`.
- Frame type bit 7 set → delta compressed: reference sample (3 × int16), then blocks
  `[delta bit width][sample count][bit-packed signed deltas, LSB first]`.
- Otherwise raw: 3 × int16 per sample.
- Values × factor: ACC in mG (÷1000 → g), GYRO in °/s (→ rad/s). Default gyro factor 2000/32768 if none is reported.
- Sample times: t_i = t_last − (N − 1 − i)/f_s.
- ACC and GYRO queues are merged in timestamp order before they reach the processor.

## 6. Storage (`src/data/RecordingRepository.ts`, expo-sqlite, file `recordings.db`)
```sql
recordings(id INTEGER PK, started_at INTEGER /*epoch ms*/, sensor TEXT /*internal|polar*/,
           device_name TEXT, duration_s REAL, sample_count INTEGER)
samples(recording_id INTEGER FK → recordings ON DELETE CASCADE, t REAL, alg1 REAL, alg2 REAL)
```
A recording is saved automatically when it stops (one transaction, prepared statement).

## 7. CSV export (`src/data/CsvExporter.ts`)
File name `elevation_<sensor>_<yyyyMMdd_HHmmss>.csv`, columns:
```
time_s,elevation_alg1_deg,elevation_alg2_deg
0.000,1.23,1.10
```
Separator from `Config.csvSeparator` (use `;` for Excel with Swedish regional settings, or import via
Data → From Text/CSV). Written to the cache folder and shared with the system share sheet.

## 8. Screens
| Screen | Content |
|---|---|
| Home | sensor choice, Polar status, scan/disconnect, start, history |
| Scan | live list of Polar devices, tap to connect, "Scan again" |
| Measurement | phase text, current alg1/alg2/time, live graph (last 10 s), Stop → Export CSV / New measurement |
| History | saved recordings, tap to open, long-press to delete |
| Recording | full graph of a saved recording, Export CSV |

## 9. Configuration (`src/config.ts`)
All constants (filter factors, update interval, scan time, sample rate, graph window, CSV separator) live here.
