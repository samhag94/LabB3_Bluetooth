# CLAUDE.md

Guidance for Claude (or any coding assistant) working in this repository.

## Project
Expo + React Native + TypeScript app for Lab B.3 (HI1033/CM2001): measure arm elevation with phone sensors
or a Polar Verity Sense over BLE, two algorithms, live graph, SQLite history, CSV export.
Read `docs/CONTEXT.md`, `docs/REQS.md` and `docs/SPEC.md` before larger changes.

## Commands
- `npm install` then `npx expo install --fix` – install and align versions
- `npm run typecheck` – must pass before any commit
- `npm run start:go` – Expo Go (no Bluetooth)
- `npm start` – Metro for the development build
- `npx expo run:android` / `eas build --profile development --platform android` – development build

## Architecture rules (MVVM – graded!)
- **Model** (`src/models`, `src/processing`, `src/sensors`, `src/ble`, `src/data`): plain TypeScript classes,
  no React imports. Processing must stay sensor-agnostic.
- **ViewModel** (`src/viewmodels/use*ViewModel.ts`): one hook per screen; holds screen state, calls models,
  shows `Alert`s for errors.
- **View** (`src/views`): render only. No BLE, database or math in views.
- No "god" classes: if a file passes ~250 lines or does two jobs, split it.
- All tuning constants live in `src/config.ts`.
- `react-native-ble-plx` is only `require`d inside `BleService` (so Expo Go keeps working) and imported as
  types elsewhere.

## Conventions
Follow `docs/STYLE.md`. Strict TypeScript, no `any`. Descriptive names. Comment *why*, not *what*.

## Keep docs in sync
- New/changed requirement status → `docs/REQS.md`
- Design change → `docs/SPEC.md`
- Test run → `docs/TEST_REPORT.md`
- Each working session with the LLM → append to `docs/MESSAGES.md`, and update `docs/LMM_PROCESS.md` if the way of working changed.

## Don'ts
- Don't add Expo Router or big UI/chart libraries; the custom navigator and SVG chart are enough.
- Don't change the CSV columns without updating SPEC and TEST_REPORT (the Excel plots depend on them).
- Don't commit `android/`, `ios/`, `node_modules/`, or any `.env`.
