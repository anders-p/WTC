# Within the Collective

An Expo companion app for iOS and Android. Routes live in `src/app/`; the Convex backend lives in `convex/`. The app does not connect to Convex yet.

## Run the app

Use Node.js 24.3 or later on the Node 24 release line.

```sh
npm ci
npm start
```

Scan the QR code with a phone that has an SDK 58-compatible version of Expo Go.

## Run Convex locally

In a separate terminal, run `CONVEX_AGENT_MODE=anonymous npx convex dev` (Bash/zsh) or `$env:CONVEX_AGENT_MODE = 'anonymous'; npx convex dev` (PowerShell). No Convex account is required.
