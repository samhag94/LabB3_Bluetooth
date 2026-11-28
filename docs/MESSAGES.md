# Messages

Section A is a log of our conversation with the LLM (one entry per session). Section B lists every message the
app shows to the user, so wording stays consistent.

## A. LLM session log

### Session 1 – 2026-11-28 – Project start
**Prompt (Samuel):**
> Help me start this project. From the lab instructions in the PDF create the following documents: LMM_PROCESS,
> MESSAGES, TEST_REPORT, USER_SCENARIOS, CLAUDE, CONTEXT, README, REQS, SPEC, STYLE. Then guide me through the lab
> step by step till I have a finished product. Help me create the file structure. I want it to be cross-platform,
> TypeScript, React Native (Expo).

**What the LLM did:**
- Read the lab PDF and listed all requirements (REQS.md).
- Chose Polar Verity Sense, live graph + local database for the 2-point level, Expo SDK 58 dev build with react-native-ble-plx.
- Created the project structure and a first full version of the code (MVVM), checked with `tsc` and a logic test.
- Wrote all 10 documents.

**Our review / changes:** _fill in_

**Next step:** install dependencies on Windows and run the app in Expo Go with phone sensors.

<!-- Copy this template for each new session:
### Session N – YYYY-MM-DD – Topic
**Prompt:**
**What the LLM did:**
**Our review / changes:**
**Next step:**
-->

## B. User-facing messages in the app

### Alerts
| Title | Message | When | Source |
|---|---|---|---|
| Bluetooth problem | Bluetooth is not available in Expo Go. Run the app as a development build (see README). | Scan in Expo Go | BleService |
| Bluetooth problem | Bluetooth permission was denied. Allow it in the phone settings. | Permission denied | BleService |
| Bluetooth problem | Bluetooth is {state}. Turn Bluetooth on and try again. | Adapter off | BleService |
| Scan failed | {ble-plx error} | Scan error | useScanViewModel |
| Connection problem | Could not connect to {name}: {reason} | Connect fails | BleService |
| Polar sensor disconnected | The connection to {name} was lost. Connect again from the home screen. | Unexpected disconnect | App.tsx |
| Sensor problem | Control point error / Data stream error: {reason} | Error during Polar stream | PolarSensorSource |
| Could not start measurement | No Polar sensor is connected. Connect one from the home screen. | Start without sensor | PolarSensorSource |
| Could not start measurement | The Polar sensor did not answer. Make sure it is switched on and close by. | Command timeout | PolarSensorSource |
| Could not start measurement | Polar {accelerometer/gyroscope} settings/start failed: {error} | PMD error code | PolarSensorSource |
| Could not start measurement | This phone does not have both an accelerometer and a gyroscope. | No sensors | InternalSensorSource |
| Could not save measurement | {reason} | SQLite error | useMeasurementViewModel |
| Export failed | {reason} | CSV/share error | view models |
| Delete measurement? | This cannot be undone. | Long-press in history | useHistoryViewModel |

### Status texts (measurement screen)
| Phase | Text |
|---|---|
| starting | Starting sensor… |
| calibrating | Hold the arm still along the body… |
| recording | Recording. Raise the arm slowly to 90° and back down. |
| stopped | Measurement finished. |
| failed | Could not start the sensor. |
