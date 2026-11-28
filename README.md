# Holt

Holt sorts your Spotify Liked Songs into playlists from a single workbench. Drag a track onto a playlist, `Shift+Click` to stack-select and drag a group, or tap `+` on mobile. Every edit lands in the **Queued** tab as a staged diff — undo individual actions or discard the whole batch, and nothing is written to Spotify until you apply.

Live demo: [holt.ottr.space](https://holt.ottr.space)

## Features

- **Staged diff queue:** Create, rename, and delete playlists, add/remove tracks, or unlike songs — review everything in `Queued` before applying.
- **Batched Spotify writes:** `Apply` flushes queued edits in causal phases (`create` → `rename` → `add` → `removeFromPlaylist` → `remove` → `delete`), chunked to Spotify's batch limits (`100` per playlist items call, `40` per `me/library` call) with light pacing to avoid `429`s.
- **Playlist inspector:** Inspect any playlist (`In liked` vs. `Entire playlist`), rename inline, bulk-clean liked songs already saved there, remove tracks, or delete the playlist.
- **Whole-library stats:** Runtime, unique artists, top artist, biggest playlist, and sorted progress bar computed across Liked Songs and all writable playlists so cleaning up Liked Songs never drops your progress.
- **30s audio previews:** Click any track cover for a draggable native audio preview (resolved via the public iTunes Search API with strict artist + title matching).

## Demo Mode

Spotify locks public Web API access (Extended Quota Mode) behind a registered business entity and 250,000+ monthly active users, capping indie apps in Development Mode at 5 manually allowlisted accounts.

Because of that, `/` boots straight into an interactive demo backed by a static library snapshot with zero Spotify API calls. Everything works locally, and `Reset` in the header restores the snapshot anytime.

## Real Spotify

The live path sits on `/login` and uses Spotify's PKCE authorization code flow. Create a `.env` file:

```env
VITE_SPOTIFY_CLIENT_ID=your-client-id
VITE_SPOTIFY_REDIRECT_URI=http://127.0.0.1:5173
```

`VITE_SPOTIFY_REDIRECT_URI` is optional in production — when omitted, Holt defaults to `window.location.origin` (so `<origin>/callback` is used automatically). Register your `/callback` URL in the Spotify Developer Dashboard and add your account to the app's User Management allowlist.

For Docker builds, pass `VITE_SPOTIFY_CLIENT_ID` (and optionally `VITE_SPOTIFY_REDIRECT_URI`) as `--build-arg`.

## Scripts

- `npm run dev` — Vite dev server
- `npm run build` — TypeScript check and production build
- `npm run lint` — ESLint
- `npm run format` — Prettier

## Stack

SolidJS, TypeScript, Vite, Tailwind CSS v4, `@thisbeyond/solid-dnd`, `ky`.
