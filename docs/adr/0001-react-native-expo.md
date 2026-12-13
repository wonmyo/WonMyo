# 0001. Build the mobile app with React Native + Expo and TypeScript

- **Status**: Proposed
- **Date**: 2026-12-13

## Context

WonMyo must run on both iOS and Android. The project also includes a
self-hosted server (sync API + MCP server), and the feature spec requires
calculation logic (volume, estimated 1RM) and the public JSON Schema to be
shared between the app and the server (`packages/core`).

As an open-source project maintained by a small team, we want:

- One codebase for both mobile platforms.
- One language across app, server and shared logic.
- A large pool of potential contributors.
- All MVP features (SQLite, local notifications, haptics, keep-awake,
  clipboard, share sheet, file export) available without writing native code.

## Decision

Build the app with **React Native using Expo** (development builds, EAS Build),
written in **TypeScript** with strict mode enabled.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **React Native + Expo** | Shares TypeScript code with the server; Expo modules cover all MVP needs; largest contributor pool | Native targets (watch, widgets) need config plugins; JS timers pause in background |
| Flutter | Consistent UI, good performance | Dart cannot share `packages/core` with the TypeScript MCP server; logic would be duplicated |
| Native (Swift + Kotlin) | Best platform integration | Two apps to build and maintain; too costly for a small open-source team |
| Kotlin Multiplatform | Shared logic, native UI | Server MCP SDK is TypeScript-first; smaller contributor pool; UI still written twice (or Compose Multiplatform, less mature on iOS) |

## Consequences

- **Positive**
  - `packages/core` (calculations, Zod schemas, types) is imported by both
    the app and the server.
  - MVP can be delivered without writing Swift or Kotlin.
- **Negative**
  - We use Expo development builds, not Expo Go, because of native modules
    (e.g. Skia, MMKV).
  - Phase 3 platform features (Apple Watch / Wear OS apps, Live Activities,
    App Intents) require native code added through Expo config plugins.
  - The rest timer must be timestamp-based with a scheduled local
    notification, because JS timers do not run in the background.
- **Follow-ups**
  - ADR 0003 (monorepo layout).
  - Choose chart, navigation and i18n libraries (see `ARCHITECTURE.md` once written).
