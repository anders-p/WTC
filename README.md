# Within the Collective

An Expo companion app for iOS and Android. From Game you can create a lobby, share its join code, and watch players join live. No account is needed. Rules and appearance Settings are in the drawer.

Routes live in `src/app/`, the Convex backend lives in `convex/`, and the [app design guide](docs/app-design.md) describes the visual style and navigation.

## Run the app

Use Node.js 24.3 or later on the Node 24 release line.

```sh
npm ci
npm start
```

Scan the QR code with a phone that has an SDK 58-compatible version of Expo Go, or run `npm start -- --web` to open the app in a browser. To use lobbies, start local Convex as described below.

## Run Convex locally

In a separate terminal, run `CONVEX_AGENT_MODE=anonymous npx convex dev` (Bash/zsh) or `$env:CONVEX_AGENT_MODE = 'anonymous'; npx convex dev` (PowerShell). No Convex account is required. Convex sets `EXPO_PUBLIC_CONVEX_URL` in `.env.local`.

For Expo Go on a physical phone, use the computer's LAN address in `EXPO_PUBLIC_CONVEX_URL` instead of `127.0.0.1` (for example, `http://192.168.1.10:3210`). Set it in the Expo terminal before starting the app. Keep both devices on the same network and allow the Convex port through the computer's firewall on that network if needed. Don't expose the local backend to the public internet.

## Test a lobby

- **Create Lobby:** enter a username and share the displayed six-digit code. A second device can use **Join Lobby** with its own username. The form suggests a random two-word username, such as `shy tortoise`, which you can edit. Usernames are unique within a lobby, ignoring case.
- **Developer Mode:** in a development build or Expo Go connected to local Convex, open **Developer Mode** from the Game menu and choose **Create Test Lobby**. Four labeled bots join one by one through the same Convex roster logic as real players. Bots don't join normal lobbies or take other actions.
- **Game Menu** keeps your seat. The app resumes your most recent lobby when reopened on the same installation and backend. Changing devices or clearing app data does not recover it. Starting the game and assigning roles are not implemented yet.

Run `npm test` for the Convex lobby tests and `npm run typecheck` for TypeScript checks.
