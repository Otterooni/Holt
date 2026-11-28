import { createSignal } from "solid-js";
import type { SandboxTrack } from "../../data/sandboxSnapshot";
import type { LikedTrack, PendingChange, Playlist, Profile } from "./types";

export const RATE_LIMIT_KEY = "spotify_rate_limited_until";
const REMOVE_AFTER_KEY = "holt_remove_after_add";

export const [profile, setProfile] = createSignal<Profile | null>(null);
export const [playlists, setPlaylists] = createSignal<Playlist[]>([]);
export const [likes, setLikes] = createSignal<LikedTrack[]>([]);
export const [pendingRemovals, setPendingRemovals] = createSignal<string[]>([]);
export const [playlistMembership, setPlaylistMembership] = createSignal<
  Record<string, string[]>
>({});
export const [playlistTracks, setPlaylistTracks] = createSignal<
  Record<string, SandboxTrack[]>
>({});
export const [pendingChanges, setPendingChanges] = createSignal<
  PendingChange[]
>([]);

export const [rateLimitedUntil, setRateLimitedUntil] = createSignal(
  Number(localStorage.getItem(RATE_LIMIT_KEY) ?? 0),
);

export const [removeAfterAdding, setRemoveAfterAddingSignal] = createSignal(
  localStorage.getItem(REMOVE_AFTER_KEY) === "true",
);

export const setRemoveAfterAdding = (value: boolean) => {
  localStorage.setItem(REMOVE_AFTER_KEY, String(value));
  setRemoveAfterAddingSignal(value);
};

export const createdPlaylistIds = new Map<string, string>();

let nextChangeId = 1;

export const allocateChangeId = () => nextChangeId++;

let sandboxLoadToken = 0;

export const beginSandboxLoad = () => {
  sandboxLoadToken += 1;
  return sandboxLoadToken;
};

export const currentSandboxLoad = () => sandboxLoadToken;

export const getUserDisplayName = () => profile()?.display_name ?? "";
export const getUserProfileImage = () => profile()?.images?.[0]?.url ?? "";
export const getUserId = () => profile()?.id ?? "";
export const getPlaylists = () => playlists();
export const getLikes = () => likes();

export const adjustPlaylistTotal = (playlistId: string, delta: number) => {
  setPlaylists((prev) =>
    prev.map((playlist) =>
      playlist.id === playlistId
        ? {
            ...playlist,
            tracks: {
              total: Math.max(0, (playlist.tracks?.total ?? 0) + delta),
            },
          }
        : playlist,
    ),
  );
};

export const rememberMembership = (trackUri: string, playlistName: string) => {
  setPlaylistMembership((prev) => {
    const existing = prev[trackUri] ?? [];
    if (existing.includes(playlistName)) return prev;
    return { ...prev, [trackUri]: [...existing, playlistName] };
  });
};

export const forgetMembership = (trackUri: string, playlistName: string) => {
  setPlaylistMembership((prev) => {
    const existing = prev[trackUri];
    if (!existing?.includes(playlistName)) return prev;

    const remaining = existing.filter((name) => name !== playlistName);
    const next = { ...prev };
    if (remaining.length > 0) next[trackUri] = remaining;
    else delete next[trackUri];
    return next;
  });
};
