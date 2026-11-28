# Arm Elevation – Lab B.3 (Bluetooth)

Cross-platform React Native app (Expo, TypeScript) that measures shoulder **abduction/adduction**
(arm elevation 0–90°) with either the **phone's own sensors** or a **Polar Verity Sense** over Bluetooth LE.
Each measurement is computed with two algorithms, shown as a live graph, saved in a local SQLite
database, and can be exported as CSV for plotting in Excel.

Course: HI1033 / CM2001 – Mobile applications, Lab B.3 (duo assignment).

## Features

| Feature | Where |
|---|---|
| Home screen: choose phone sensors or Polar, start measurement | `src/views/screens/HomeScreen.tsx` |
| Scan for Bluetooth devices, **only Polar devices shown** | `src/ble/BleService.ts`, `ScanScreen.tsx` |
| Connect to a Polar sensor; alert on connection problems / disconnect | `BleService.ts`, `App.tsx` |
| Algorithm 1: accelerometer angle + EWMA filter | `src/processing/AngleProcessor.ts` |
| Algorithm 2: complementary filter (accelerometer + gyroscope) | `src/processing/AngleProcessor.ts` |
| Live graph during measurement, full graph afterwards | `src/views/components/LineChart.tsx` |
| Saved measurements in SQLite, history view, export old results | `src/data/RecordingRepository.ts`, `HistoryScreen.tsx` |
| CSV export (time + both angles) through the share sheet | `src/data/CsvExporter.ts` |

Higher-level requirements chosen (2 points): **live graph** and **local database**. See `docs/REQS.md`.

## Important: Bluetooth needs a development build

`react-native-ble-plx` is native code, so it does **not** run in Expo Go. You need a *development build*
(your own version of Expo Go with the Bluetooth module inside). Phone sensors and history do work in Expo Go,
which is handy for the first steps.

## Setup (Windows)

Requirements: Node.js 20 LTS or newer, Git, an Android phone (USB debugging on) or an iPhone.

```powershell
cd "C:\Mobila Applikationer\Lab3\LabB3_Bluetooth"
npm install
npx expo install --fix      # aligns all versions with the Expo SDK
npm run typecheck
```

### Run in Expo Go (phone sensors only)

```powershell
npm run start:go
```
Scan the QR code with Expo Go.

### Development build (needed for Polar)

Option A – cloud build with EAS (no Android Studio needed):
```powershell
npm install -g eas-cli
eas login
eas build --profile development --platform android
```
Install the APK from the link on the phone, then run `npm start` and open the project in the dev build.

Option B – local build with Android Studio installed:
```powershell
npx expo run:android
```

iPhone: building for iOS needs a Mac (`npx expo run:ios`) or EAS with an Apple developer account.

## Using the app

1. Strap the phone or the Polar sensor to the side of the upper arm.
2. On the home screen choose **Phone sensors** or **Scan for Polar sensor** → tap your device.
3. Let the arm hang along the body, press **Start measurement**, hold still ~0.5 s (the app finds 0°).
4. Raise the arm sideways to 90° and lower it again. Press **Stop**.
5. Press **Export CSV** and save/send the file. Older measurements are under **Saved measurements**.

## Project structure

```
App.tsx                 root: providers + screen switch
index.ts                entry point
app.json / eas.json     Expo config (BLE plugin, permissions) / build profiles
src/
  config.ts             all tuning constants (filter factors, rates, CSV separator)
  models/               types + MeasurementSession (sensor -> processor -> samples)
  processing/           AngleProcessor (algorithms 1 & 2), vector math
  sensors/              SensorSource interface, InternalSensorSource, PolarSensorSource
    polar/PmdProtocol.ts  Polar PMD BLE protocol: commands + frame parsing
  ble/BleService.ts     permissions, scan (Polar only), connect, disconnect
  data/                 RecordingRepository (SQLite), CsvExporter
  state/                tiny observable store for app-wide state
  viewmodels/           one hook per screen (MVVM view models)
  views/                screens + reusable components
  navigation/           minimal stack navigator
docs/                   CONTEXT, REQS, SPEC, STYLE, USER_SCENARIOS, TEST_REPORT, LMM_PROCESS, MESSAGES
```

## Documentation

- `docs/CONTEXT.md` – the assignment and our decisions
- `docs/REQS.md` – requirement list with traceability
- `docs/SPEC.md` – architecture, algorithms, Polar protocol, data formats
- `docs/STYLE.md` – coding conventions
- `docs/USER_SCENARIOS.md` – scenarios used for testing and the demo
- `docs/TEST_REPORT.md` – test plan and results
- `docs/LMM_PROCESS.md` – how an LLM (Claude) was used in the work
- `docs/MESSAGES.md` – log of prompts/messages with the LLM, and the app's user-facing messages
- `CLAUDE.md` – instructions for Claude Code when working in this repo
