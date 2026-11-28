# Requirements

Source: Lab B.3 PDF. Status: ☐ not started · ◐ implemented, not verified · ☑ verified on device.
Update the status column after each test run (see TEST_REPORT.md).

## Basic requirements (1 point)
| ID | Requirement | Implemented in | Status |
|---|---|---|---|
| B-1 | Home screen where the user can choose the internal sensor and start a measurement | HomeScreen, useHomeViewModel | ◐ |
| B-2 | During the measurement the user can stop it | MeasurementScreen, MeasurementSession.stop | ◐ |
| B-3 | After stopping, the user can export the data (elevation + timestamps) as CSV | CsvExporter, useMeasurementViewModel.exportData | ◐ |
| B-4 | Both algorithms are computed and saved during a recording | AngleProcessor, MeasurementSession | ◐ |
| B-5 | At least one of the options O-1..O-3 | O-1 and O-2 | ◐ |

## Higher-level requirements (2 points)
| ID | Requirement | Implemented in | Status |
|---|---|---|---|
| H-1 | At least two of O-1..O-3 | O-1 + O-2 | ◐ |
| H-2 | Home screen: connect to a Bluetooth sensor | HomeScreen → ScanScreen, BleService | ◐ |
| H-3 | Home screen: choose Bluetooth sensor or internal sensors | HomeScreen (radio options) | ◐ |
| H-4 | Start, stop and export work with the Bluetooth sensor too | PolarSensorSource | ◐ |

## Options
| ID | Option | Implemented in | Status |
|---|---|---|---|
| O-1 | Continuously updated graph of the elevation during the measurement, and the graph shown afterwards | LineChart, useMeasurementViewModel | ◐ |
| O-2 | Measurements saved in a local database, separate view for old results, export old results | RecordingRepository, HistoryScreen, RecordingScreen | ◐ |
| O-3 | Background recording with notification | not chosen | – |

## Detailed (mandatory) requirements
| ID | Requirement | Implemented in | Status |
|---|---|---|---|
| D-1 | Scan for Bluetooth devices, **only Polar devices are shown** | BleService.startScan (name prefix `Polar`) | ◐ |
| D-2 | User can connect to a sensor from the scan list | ScanScreen, BleService.connect | ◐ |
| D-3 | If there is a problem with the Polar connection, an **alert** is shown | useScanViewModel, PolarSensorSource errors, App.tsx disconnect alert | ◐ |
| D-4 | Recording with internal **and** external sensor can be started from the home screen | HomeScreen | ◐ |

## Algorithms
| ID | Requirement | Implemented in | Status |
|---|---|---|---|
| A-1 | Algorithm 1: angle from accelerometer only, filtered with EWMA `y(n)=αx(n)+(1−α)y(n−1)` | AngleProcessor | ◐ (unit-tested in simulation) |
| A-2 | Algorithm 2: complementary filter `y(n)=αx₁(n)+(1−α)x₂(n)` of accelerometer angle and gyroscope angle; α tuned to remove gyro drift but keep response | AngleProcessor, Config.fusionAlpha | ◐ (unit-tested in simulation) |

## Quality and hand-in
| ID | Requirement | Status |
|---|---|---|
| Q-1 | Solution organised in appropriate classes; descriptive names | ◐ |
| Q-2 | Structured and documented code, MVVM, no god classes | ◐ |
| Q-3 | One class processes data, separate classes acquire data from each sensor (hint) | ◐ AngleProcessor / InternalSensorSource / PolarSensorSource |
| Q-4 | Source code submitted at least one day before the presentation | ☐ |

## Presentation
| ID | Deliverable | Status |
|---|---|---|
| P-1 | Excel plot, internal sensor, slow (10 s) 0→90→0, alg 1 + alg 2 | ☐ |
| P-2 | Excel plot, internal sensor, fast (1 s) | ☐ |
| P-3 | Excel plot, Polar sensor, slow | ☐ |
| P-4 | Excel plot, Polar sensor, fast | ☐ |
