# Holt

Holt sorts your Spotify liked songs into playlists from a single workbench. Drag a track onto a playlist, or Shift+Click to stack several and drag them as one group. Every move lands in a pending diff instead of hitting the API, so you can undo or discard each change, and nothing is written to Spotify until you apply.

## Demo

The site boots a bundled static snapshot of a Spotify library on `/`: liked songs, playlists and their membership map, all in local state. There are no network calls, so the whole interface — sorting, drag stacks, the diff drawer — works against that snapshot. `Reset` in the header restores it. This is what visitors see.

## Real Spotify

The live path sits on the unlisted `/login` route and runs the PKCE authorization code flow. It needs two variables in `.env`:

```
VITE_SPOTIFY_CLIENT_ID=your-client-id
VITE_SPOTIFY_REDIRECT_URI=http://127.0.0.1:5173
```

Register `http://127.0.0.1:5173/callback` as a redirect URI on the Spotify app. While the app is in Developer Mode, only accounts added to the app's allowlist can authorize it.

## Scripts

- `npm run dev` — Vite dev server
- `npm run build` — typecheck and production build
- `npm run lint` — ESLint
- `npm run format` — Prettier

## Stack

SolidJS, Vite, Tailwind CSS v4.
