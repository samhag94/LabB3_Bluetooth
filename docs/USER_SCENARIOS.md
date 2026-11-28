# User scenarios

Persona: **Ergonomist / test person** who wants to see how high the arm is raised, and **student presenter** at the lab demo.

## US-1 Slow abduction with phone sensors
1. Strap the phone to the outside of the upper arm (screen facing out, top of the phone towards the shoulder).
2. Home → choose **Phone sensors** → **Start measurement**.
3. Hold still until "Recording" appears (≈0.5 s).
4. Raise the arm sideways to horizontal in ~5 s, lower it in ~5 s.
5. **Stop** → graph of the whole measurement is shown and it is saved.
6. **Export CSV** → save to Drive / e-mail.
Expected: both curves go from ≈0° to ≈90° and back; algorithm 2 is smoother.
Covers: B-1…B-4, O-1, O-2, A-1, A-2.

## US-2 Fast abduction with phone sensors
Same as US-1 but up and down in ~1 s.
Expected: algorithm 1 lags and/or overshoots because of arm acceleration; algorithm 2 follows the motion better.

## US-3 Find and connect the Polar sensor
1. Switch on the Polar Verity Sense (press button, LED blinks). Make sure it is not connected to Polar Flow.
2. Home → **Scan for Polar sensor**.
3. Only devices named "Polar …" appear (other BLE devices nearby are hidden).
4. Tap the sensor → back on Home it says "Connected to Polar Sense XXXX", and **Polar sensor** is selected.
Covers: H-2, H-3, D-1, D-2.

## US-4 Slow and fast abduction with the Polar sensor
Same as US-1 and US-2 with **Polar sensor** selected and the sensor strapped to the upper arm.
Covers: H-4, D-4, P-3, P-4.

## US-5 Connection problems
- a) Bluetooth is off → tap scan → alert "Bluetooth is PoweredOff. Turn Bluetooth on…".
- b) Permission denied → alert explaining it must be allowed in settings.
- c) During a Polar measurement switch the sensor off / walk away → alert "Polar sensor disconnected"; the measurement stops and what was recorded is saved.
- d) Sensor does not answer a command → alert "The Polar sensor did not answer…".
Covers: D-3.

## US-6 Look at an old measurement
Home → **Saved measurements** → tap a measurement → graph shown → **Export CSV**. Long-press deletes after confirmation.
Covers: O-2.

## US-7 Presentation
1. Before the demo: run US-1, US-2, US-4 (slow + fast) and export the 4 CSV files.
2. In Excel make one line chart per file with `time_s` on X and both algorithm columns on Y (see TEST_REPORT.md §4).
3. At the demo: show the live app with one sensor, then the 4 plots.
Covers: P-1…P-4.
