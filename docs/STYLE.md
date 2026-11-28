# Code style

## Language and tooling
- TypeScript in `strict` mode with `noUnusedLocals`/`noUnusedParameters`. `npm run typecheck` must pass.
- No `any`. Use `unknown` and narrow, or write a type.
- Formatting: 2 spaces, single quotes, semicolons, trailing commas, max ~120 characters per line
  (Prettier defaults with `printWidth: 120, singleQuote: true` if you add Prettier).

## Naming
| Thing | Style | Example |
|---|---|---|
| Classes, types, interfaces, components | PascalCase | `AngleProcessor`, `SensorSource`, `LineChart` |
| Functions, variables, fields | camelCase, verb for functions | `startScan`, `latestGyro` |
| View model hooks | `use<Screen>ViewModel` | `useMeasurementViewModel` |
| Screens | `<Name>Screen.tsx` | `HistoryScreen.tsx` |
| Constants | in `Config`, camelCase keys | `Config.fusionAlpha` |
| Booleans | `is/has/can` prefix | `isCalibrating`, `canStart` |
| Units | in the name or the doc comment | `durationS`, `scanDurationMs`, "rad/s" |

## MVVM rules
- Models: plain classes or pure functions; no React, no `Alert`.
- View models: React hooks; own the screen state; catch errors and show `Alert`.
- Views: layout and styling only; get everything from the view model.
- One class/hook = one responsibility. Split files over ~250 lines.

## Comments
- Every exported class gets a short doc comment saying what it is for.
- Explain the *why* (physics, protocol details, platform quirks), not what the code obviously does.
- Formulas in comments use the same symbols as SPEC.md.

## Errors
- Model code throws `Error` with a message that a user can understand.
- User-visible texts are listed in `MESSAGES.md` (section B).

## Styling
- Colours and spacing come from `src/views/theme.ts`. `StyleSheet.create` at the bottom of each file.
- Algorithm 1 is always blue, algorithm 2 always orange (same in the app and in the Excel plots).

## Git
- Small commits, present tense: `Add Polar delta frame parser`.
- Never commit `node_modules/`, `android/`, `ios/`, `.env`.
