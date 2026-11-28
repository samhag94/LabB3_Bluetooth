# Context

## The assignment
Lab B.3 "Programming & Sensors" (HI1033 / CM2001). The ergonomics department wants an app that monitors
**arm elevation** during a workday, to estimate shoulder strain. As a proof of concept the app measures
abduction/adduction of the shoulder over a short period (10–30 s): the user straps the phone or a Polar
sensor to the arm and slowly raises the arm from rest (0°, arm along the body) to horizontal (90°) and back.

- Duo assignment; both students must have passed Lab 1.1.
- Source code must be submitted **at least one day before** the presentation.
- Code quality is graded: sensible classes, descriptive names, documented code, MVVM (or MVC) and no "god" classes.

## What has to be shown at the presentation
- The app running with both the internal sensor and a Bluetooth sensor.
- Excel plots of exported CSV data with **algorithm 1 and algorithm 2** for **both sensors**, for
  a **slow** motion (≈10 s, 0→90→0) and a **fast** motion (≈1 s).

## Sensors
- Internal: phone accelerometer + gyroscope (expo-sensors).
- External: one of Polar Verity Sense, Movesense or Seeed Studio. **We use the Polar Verity Sense**,
  because the detailed requirements talk about Polar devices (scan must only show Polar devices).

## Our decisions
| Decision | Choice | Why |
|---|---|---|
| Platform | React Native + Expo, TypeScript | cross-platform requirement from the team |
| BLE library | react-native-ble-plx (config plugin) | works with Expo dev builds; Polar has no official RN SDK |
| Polar data | Own implementation of the PMD protocol (`PmdProtocol.ts`) | gives us ACC + GYRO streams without native code |
| Higher-level options (2 p) | Live graph + local database | both work in Expo without background-service complexity |
| Background recording | Not done | needs foreground service / BLE background modes; out of scope |
| Navigation | Small custom stack navigator | 5 screens, avoids extra native deps |
| Graph | Own SVG line chart (react-native-svg) | small, full control, no chart library |
| Storage | expo-sqlite | required "local database" |
| Export | CSV via expo-file-system + expo-sharing | user can save to Drive / mail it to themselves for Excel |
| Architecture | MVVM: models (classes) / view models (hooks) / views | recommended by the lab |

## Constraints
- Development on Windows: Android is the easiest target. iOS builds need a Mac or EAS + Apple developer account.
- Bluetooth does not work in Expo Go → a development build is needed.
- The Polar sensor must be charged, switched on and not connected to another app (e.g. Polar Flow).
