import {
  sandboxSnapshot,
  type SandboxLikedTrack,
  type SandboxPlaylist,
  type SandboxProfile,
  type SandboxTrack,
} from "../../data/sandboxSnapshot";
import { setSearchQuery } from "../search";
import { bumpSandboxEpoch, setActiveFilter, setMobilePane } from "../ui";
import { isSandboxMode } from "./client";
import {
  addTrackToPlaylist,
  createPlaylist,
  deletePlaylist,
  removeFromLikedSongs,
  renamePlaylist,
} from "./mutations";
import {
  beginSandboxLoad,
  createdPlaylistIds,
  currentSandboxLoad,
  likes,
  pendingChanges,
  playlistMembership,
  playlists,
  RATE_LIMIT_KEY,
  setLikes,
  setPendingChanges,
  setPendingRemovals,
  setPlaylistMembership,
  setPlaylistTracks,
  setPlaylists,
  setProfile,
  setRateLimitedUntil,
} from "./state";
import type { LikedTrack, Playlist, Profile } from "./types";

const cloneTrack = (source: SandboxTrack): SandboxTrack => ({
  ...source,
  artists: source.artists.map((artist) => ({ ...artist })),
  album: {
    ...source.album,
    images: source.album.images.map((image) => ({ ...image })),
  },
});

export const cloneProfile = (source: SandboxProfile): Profile => ({
  ...source,
  images: source.images.map((image) => ({ ...image })),
});

export const clonePlaylist = (source: SandboxPlaylist): Playlist => ({
  ...source,
  owner: { ...source.owner },
  images: source.images.map((image) => ({ ...image })),
  tracks: { ...source.tracks },
});

const cloneLikes = (source: SandboxLikedTrack[]): LikedTrack[] =>
  source.map((like) => ({
    added_at: like.added_at,
    track: cloneTrack(like.track),
  }));

const cloneMembership = (source: Record<string, string[]>) =>
  Object.fromEntries(
    Object.entries(source).map(([uri, names]) => [uri, [...names]]),
  );

const clonePlaylistTracks = (source: Record<string, SandboxTrack[]>) =>
  Object.fromEntries(
    Object.entries(source).map(([id, tracks]) => [id, tracks.map(cloneTrack)]),
  );

const waitFrame = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

const hydrateSandbox = () => {
  beginSandboxLoad();
  setProfile(cloneProfile(sandboxSnapshot.profile));
  setPlaylists(sandboxSnapshot.playlists.map(clonePlaylist));
  setLikes(cloneLikes(sandboxSnapshot.likes));
  setPlaylistMembership(cloneMembership(sandboxSnapshot.membership));
  setPlaylistTracks(clonePlaylistTracks(sandboxSnapshot.playlistTracks));
  setPendingRemovals([]);
};

export const streamSandboxLikes = async (token: number) => {
  const all = cloneLikes(sandboxSnapshot.likes);
  const batchSize = 50;
  setLikes(all.slice(0, batchSize));

  for (let offset = batchSize; offset < all.length; offset += batchSize) {
    await waitFrame(55);
    if (token !== currentSandboxLoad() || !isSandboxMode()) return;
    setLikes(all.slice(0, offset + batchSize));
  }
};

const seedDemoQueue = async (token: number) => {
  const stale = () => token !== currentSandboxLoad() || !isSandboxMode();

  if (stale()) return;
  if (pendingChanges().length > 0) return;

  const allLikes = likes();
  const allPlaylists = playlists();
  const membership = playlistMembership();

  const unsorted = allLikes.filter(
    (like) => (membership[like.track.uri]?.length ?? 0) === 0,
  );
  const sorted = allLikes.filter(
    (like) => (membership[like.track.uri]?.length ?? 0) > 0,
  );

  const addTrack = unsorted[0]?.track;
  const addTarget =
    allPlaylists.find((p) => p.name === "3am summer vibes") ?? allPlaylists[0];
  if (addTrack && addTarget) {
    await addTrackToPlaylist(
      addTarget.id,
      addTrack.uri,
      addTrack.name,
      addTarget.name,
    );
  }
  if (stale()) return;

  const { playlist: createdDemo } = await createPlaylist(
    "Late Night Drive",
    "Staged demo playlist",
    false,
  );
  const createTrack = unsorted[1]?.track;
  if (createTrack) {
    await addTrackToPlaylist(
      createdDemo.id,
      createTrack.uri,
      createTrack.name,
      createdDemo.name,
    );
  }
  if (stale()) return;

  const renameTarget =
    allPlaylists.find((p) => p.name === "The classics") ?? allPlaylists[1];
  if (renameTarget) {
    renamePlaylist(renameTarget, "All-Time Classics");
  }
  if (stale()) return;

  const unlikeTrack = sorted[0]?.track ?? unsorted[2]?.track;
  if (unlikeTrack) {
    await removeFromLikedSongs(unlikeTrack.uri);
  }
  if (stale()) return;

  const deleteTarget =
    allPlaylists.find((p) => p.name === "If you know you know") ??
    allPlaylists[allPlaylists.length - 1];
  if (deleteTarget && deleteTarget.id !== addTarget?.id) {
    deletePlaylist(deleteTarget);
  }
};

export const streamSandboxMembership = async (token: number) => {
  setPlaylistMembership({});
  setPlaylistTracks(clonePlaylistTracks(sandboxSnapshot.playlistTracks));

  const byPlaylist = new Map<string, string[]>();
  for (const [uri, names] of Object.entries(sandboxSnapshot.membership)) {
    for (const name of names) {
      const list = byPlaylist.get(name) ?? [];
      list.push(uri);
      byPlaylist.set(name, list);
    }
  }

  for (const playlist of sandboxSnapshot.playlists) {
    const uris = byPlaylist.get(playlist.name);
    if (!uris || uris.length === 0) continue;
    await waitFrame(65);
    if (token !== currentSandboxLoad() || !isSandboxMode()) return;
    setPlaylistMembership((prev) => {
      const next = { ...prev };
      for (const uri of uris) {
        const existing = next[uri] ?? [];
        if (!existing.includes(playlist.name)) {
          next[uri] = [...existing, playlist.name];
        }
      }
      return next;
    });
  }

  await seedDemoQueue(token);
};

export const resetSandbox = () => {
  hydrateSandbox();
  setPendingChanges([]);
  createdPlaylistIds.clear();
  setRateLimitedUntil(0);
  localStorage.removeItem(RATE_LIMIT_KEY);
  setSearchQuery("");
  setActiveFilter("all");
  setMobilePane("songs");
  bumpSandboxEpoch();
  void seedDemoQueue(currentSandboxLoad());
};
