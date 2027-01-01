# WonMyo Feature Specification

> An open-source mobile app for logging weight training by muscle group

## Principles

- **Local-first**: Works fully on-device, no server required
- **Open source**: Both the app and the self-hosted server are public
- **Leave AI to external tools**: Export + copy a prompt, or use a self-hosted MCP server

## Legend

| Tag | Meaning |
|---|---|
| **[M]** | MVP |
| **[2]** | Phase 2 |
| **[3]** | Phase 3 and later |

---

## 1. Workout Logging

- Start/end sessions, with total workout time tracked automatically **[M]**
- Per-set input: weight, reps, RPE/RIR **[M]**
- Set types: warm-up, working set, drop set, failure set **[M]**
- Supersets: group two or more exercises and alternate their sets **[M]**
- Previous record for the same exercise shown next to the input fields **[M]**
- Quick entry **[M]**
  - Copy the previous set
  - ±2.5 kg / ±1 rep steppers
  - Large touch targets
- Rest timer **[M]**
  - Starts automatically when a set is completed
  - Default rest time configurable per exercise
  - Lock-screen notification and vibration
- Notes per set and per exercise **[M]**
- Keep the screen on during a workout **[M]**
- Log a past workout after the fact **[M]**
  - Pick the date and start time (also reachable by tapping a date in the calendar view)
  - Duration entered manually or left blank
  - Same set input as live logging (weight, reps, RPE/RIR, set type), without the rest timer
  - Start from a routine template or from scratch
- Edit or delete saved sessions **[M]**
  - Change date/time, exercises, sets, and notes
  - Add or remove exercises and sets
  - Statistics, PRs, and muscle volume recalculated after edits

## 2. Exercise Library

- Built-in exercise database (based on an openly licensed dataset) **[M]**
  - Primary and secondary muscles linked (with weights)
  - Equipment: barbell, dumbbell, machine, cable, bodyweight
  - Movement patterns: push, pull, hinge, squat
- Add custom exercises and assign muscles manually **[M]**
- Exercise search and filters: by muscle, by equipment **[M]**
- Exercise guides: form cues, common mistakes, illustrations **[2]**

## 3. Routines & Programs

- Save routine templates; load one and start right away **[M]**
- Choose whether to apply changes made during a workout back to the original routine **[M]**
- Build weekly split programs (3-day split, 5-day split, PPL, etc.) **[2]**
- Automatic suggestion of today's routine **[2]**

## 4. Per-Muscle Analytics

- Weekly set count and total volume per muscle **[2]**
  - Secondary muscle weighting applied (e.g., 0.5 sets)
- Body heatmap: front/back body figure showing stimulus over the last 7 and 30 days **[2]**
- Muscle detail screen: exercise list, volume trend, recent records **[2]**
- Imbalance detection: push:pull ratio, quad:hamstring ratio **[3]**
- Recovery estimation: based on time since last stimulus and volume **[3]**

## 5. Progress & Statistics

- Per-exercise charts: top weight, estimated 1RM, session volume **[M]**
- Calendar view: workout days marked, records viewable by date **[M]**
- Workout streaks **[2]**
- Personal record (PR) tracking: 1/3/5/10RM, best volume, notification when beaten **[2]**
- Weekly and monthly reports **[2]**
- Body measurements: weight, body-fat percentage, circumferences, progress photo comparison **[2]**

## 6. Training Aids

- kg/lb unit toggle (stored in kg) **[M]**
- Plate calculator **[2]**
- Automatic warm-up set calculation **[2]**
- Progressive overload suggestions: configurable double-progression rules **[3]**
- Deload reminders: detect plateaus and accumulated fatigue **[3]**

## 7. AI Integration (Using External AI Apps)

- "Ask AI" **[M]**
  - Choose a time range (e.g., last 4 weeks)
  - Generate precomputed summary data: volume per muscle, 1RM trends, PRs, stalled exercises
    (only the calculations are part of the MVP; their screens follow in later phases)
  - Choose a prompt template: weekly review, routine recommendation, plateau analysis
  - Hand off to an AI app via clipboard copy or the share sheet
- Export scope settings: sensitive items are left out unless enabled
  - Workout notes **[M]**
  - Body weight, measurements and photos **[2]**
- Notice about sending data externally (on first use) **[M]**
- Import AI responses **[2]**
  - Paste a routine in the specified JSON format → schema validation → saved as a routine
- Prompt templates in Korean and English **[M]**
- Community-contributed prompt templates **[2]**

## 8. Data Management & Sync

- Stored in a local database; fully functional offline **[M]**
- Data export: JSON (public schema), CSV **[M]**
- Data import: native JSON, CSV from other apps (Strong, Hevy, etc.) **[2]**
- Self-hosted server sync (optional) **[3]**
  - Enter server URL and token
  - Conflict resolution based on UUIDs, modification timestamps, and deletion markers
- Cloud storage backup: iCloud, Google Drive **[3]**

## 9. Platform Integration

- Export workout sessions to Apple Health / Health Connect **[3]**
- Watch app: set completion check-off, rest timer, heart rate **[3]**
- iOS App Intents / Siri Shortcuts: view records, quick logging **[3]**

## 10. Settings & Misc

- Dark mode **[M]**
- Language setting (Korean/English) **[M]**
- Analytics and crash reports, collected only with opt-in consent **[3]**
  (nothing is collected before that)
- Disclaimer that the app does not provide medical advice **[M]**
- Share workout summary card images **[2]**

---

## Separate Component: Self-Hosted Server (Open Source)

- Packaged as a single Docker image: sync API, SQLite, MCP server
- MCP transports: Streamable HTTP (remote), stdio (local desktop)
- MCP tools
  - Read: workout logs, per-exercise history, volume per muscle, PRs, routine list
  - Write (off by default): add workout logs, save routines
- Authentication: token required (default) → optional OAuth support
- Multi-architecture builds (x86, ARM64), with a tunneling guide

## Shared Foundation (Non-Functional Requirements)

- Public JSON Schema with `schema_version` management
- Exercise IDs are fixed slugs; custom exercises use `custom:<uuid>`
- Calculation logic (volume, 1RM) shared between app and server via `packages/core`
- License: MIT; exercise database and image sources credited in `NOTICE`

## Tech Stack

| Area | Choice |
|---|---|
| App | React Native + Expo, TypeScript |
| Local DB | SQLite (`expo-sqlite`) + Drizzle ORM |
| State management | Zustand |
| Schema validation | Zod |
| Monorepo | pnpm workspaces + Turborepo |
| Server | MCP TypeScript SDK + Hono, Drizzle, SQLite |
