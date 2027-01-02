# WonMyo

> **Earn your muscle.** An open-source, muscle-focused weight training log.

**WonMyo** = *won* (earned) + *myo* (muscle).

WonMyo is a mobile app that tracks your strength training by muscle:
which exercises you did, with what weight, for how many reps.
It works fully offline and stores your data on your device.

## Features

- **Fast set logging**: weight, reps and RPE, with your previous session
  shown inline and a built-in rest timer
- **Muscle-based insights**: weekly volume per muscle, a body heatmap
  and imbalance checks
- **Progress tracking**: estimated 1RM, personal records and history charts
- **Routines**: reusable workout templates and training splits
- **Bring your own AI**: export a summary with a ready-made prompt and
  paste it into ChatGPT, Claude, Gemini or any AI you already use
- **Self-hostable MCP server** (optional): connect your workout data
  directly to AI assistants that support MCP, on your own server
- **Your data, your control**: local-first, open JSON schema,
  CSV/JSON export, no tracking by default

## Documentation

- [Feature specification](docs/FEATURES.md)
- [Architecture overview](docs/ARCHITECTURE.md)
- [Architecture decisions and design docs](docs/README.md)

## Development

You need [Node.js](https://nodejs.org) 26 (see `.nvmrc`) and
[pnpm](https://pnpm.io) 12.

```bash
pnpm install   # install everything
pnpm check     # formatting, lint, types and tests, the same as in CI
pnpm format    # fix the formatting
```

The app uses native modules, so it runs as a development build, not in Expo Go.
The first command builds and installs it, which needs Xcode with CocoaPods for
iOS or Android Studio for Android. After that, `pnpm mobile` is enough.

```bash
pnpm --filter @wonmyo/mobile ios
pnpm --filter @wonmyo/mobile android
```

After changing a table in `packages/db/src/schema`, create the migration and
commit it with the change. Never edit a migration that is already on `main`.

```bash
pnpm --filter @wonmyo/db generate --name add_body_weight   # a short name for the change
```

After adding an exercise to `packages/exercises/data`, run
`pnpm --filter @wonmyo/exercises generate`. The rules for names and muscles are
in the [exercise library design](docs/design/exercise-library.md).

Where everything lives is described in the
[architecture overview](docs/ARCHITECTURE.md#2-repository-layout).

## Status

🚧 Early development. Feedback and contributions are welcome!

## License

[MIT](LICENSE)