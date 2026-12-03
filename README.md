<p align="center">
  <img src="assets/images/icon.png" alt="Lexicon app icon" width="160" />
</p>

<h1 align="center">Lexicon</h1>

## Description

A minimal word checker for word games. Enter a word to see whether it's valid in NWL2023 and what it
means. Works offline. Built with Expo for iOS, Android and web.

## Development

Requires Node 24 and pnpm.

```bash
pnpm install          # install dependencies
pnpm ios              # build and run the dev client (or: pnpm android)
pnpm start            # dev server, once a dev client is installed
pnpm web              # run in the browser
pnpm check            # lint, formatting, types and tests
pnpm run doctor       # Expo dependency checks ("run" is required)
```

Build for TestFlight:

```bash
pnpm eas build --platform ios --profile production --auto-submit
```

Bump `version` in `app.json` whenever native code changes, so updates only reach compatible builds.
