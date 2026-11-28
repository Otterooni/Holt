import type { SandboxTrack } from "../../data/sandboxSnapshot";
import { api, isSandboxMode, rateLimited } from "./client";
import { queueChange, undoChange } from "./queue";
import {
  adjustPlaylistTotal,
  createdPlaylistIds,
  forgetMembership,
  getUserId,
  likes,
  pendingChanges,
  pendingRemovals,
  playlistMembership,
  playlistTracks,
  playlists,
  rememberMembership,
  setLikes,
  setPendingChanges,
  setPendingRemovals,
  setPlaylistMembership,
  setPlaylistTracks,
  setPlaylists,
} from "./state";
import type { Playlist } from "./types";

export const removeFromLikedSongs = async (
  trackUri: string,
): Promise<number | null> => {
  const liked = likes().find((like) => like.track.uri === trackUri);
  if (!liked || pendingRemovals().includes(trackUri)) return null;

  const artists = liked.track.artists.map((artist) => artist.name).join(", ");

  setPendingRemovals((prev) => [...prev, trackUri]);

  return queueChange({
    kind: "remove",
    label: liked.track.name,
    title: liked.track.name,
    detail: artists
      ? `${artists} · Remove from Liked Songs`
      : "Remove from Liked Songs",
    artwork: liked.track.album.images?.[0]?.url,
    artworkKind: "album",
    artworkSeed: liked.track.name,
    trackUri,
    undo: () =>
      setPendingRemovals((prev) => prev.filter((uri) => uri !== trackUri)),
    run: async () => {
      if (!isSandboxMode()) {
        await api.delete(`me/library?uris=${encodeURIComponent(trackUri)}`);
      }

      setPendingRemovals((prev) => prev.filter((uri) => uri !== trackUri));
      setLikes((prev) => prev.filter((like) => like.track.uri !== trackUri));
    },
  });
};

export const createPlaylist = async (
  name: string,
  description: string,
  isPublic: boolean,
): Promise<{ playlist: Playlist; changeId: number }> => {
  const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const draft: Playlist = {
    id: tempId,
    name,
    description,
    owner: { id: getUserId() },
    images: [],
    tracks: { total: 0 },
  };

  setPlaylists((prev) => [draft, ...prev]);
  setPlaylistTracks((prev) => ({ ...prev, [tempId]: [] }));

  const changeId = queueChange({
    kind: "create",
    label: name,
    title: name,
    detail: "New playlist",
    artworkKind: "playlist",
    artworkSeed: name,
    playlistId: tempId,
    undo: () => {
      const orphanUris = new Set<string>();
      for (const change of [...pendingChanges()].reverse()) {
        if (change.kind === "add" && change.playlistId === tempId) {
          if (change.trackUri) orphanUris.add(change.trackUri);
          undoChange(change.id);
        }
      }
      // "Remove after adding" queues a paired unlike; it dies with the playlist.
      if (orphanUris.size > 0) {
        for (const change of [...pendingChanges()].reverse()) {
          if (
            change.kind === "remove" &&
            change.trackUri &&
            orphanUris.has(change.trackUri)
          ) {
            undoChange(change.id);
          }
        }
      }
      setPlaylists((prev) => prev.filter((playlist) => playlist.id !== tempId));
      setPlaylistTracks((prev) => {
        const next = { ...prev };
        delete next[tempId];
        return next;
      });
    },
    run: async () => {
      if (isSandboxMode()) return;

      // A staged playlist can be renamed before it is applied; the current name wins.
      const finalName =
        playlists().find((item) => item.id === tempId)?.name ?? name;

      const created: { id: string } = await api
        .post("me/playlists", {
          json: { name: finalName, description, public: isPublic },
        })
        .json();

      createdPlaylistIds.set(tempId, created.id);
      setPlaylists((prev) =>
        prev.map((playlist) =>
          playlist.id === tempId ? { ...playlist, id: created.id } : playlist,
        ),
      );
      setPlaylistTracks((prev) => {
        const next = { ...prev };
        const tracks = next[tempId];
        if (tracks) {
          next[created.id] = tracks;
          delete next[tempId];
        }
        return next;
      });
    },
  });

  return { playlist: draft, changeId };
};

export const renamePlaylist = (
  playlist: Playlist,
  nextName: string,
): number | null => {
  const trimmed = nextName.trim();
  const prevName = playlist.name;
  if (!trimmed || trimmed === prevName) return null;

  const swapName = (from: string, to: string) => {
    setPlaylists((prev) =>
      prev.map((item) =>
        item.id === playlist.id ? { ...item, name: to } : item,
      ),
    );
    setPlaylistMembership((prev) => {
      let changed = false;
      const next: Record<string, string[]> = {};
      for (const [uri, names] of Object.entries(prev)) {
        if (names.includes(from)) {
          changed = true;
          next[uri] = names.map((name) => (name === from ? to : name));
        } else {
          next[uri] = names;
        }
      }
      return changed ? next : prev;
    });
    const retext = (text: string) => text.split(from).join(to);
    setPendingChanges((prev) =>
      prev.map((change) =>
        // A rename row records a past transition, so only destination names are rewritten.
        change.playlistId !== playlist.id ||
        (change.kind !== "add" && change.kind !== "create")
          ? change
          : {
              ...change,
              label: retext(change.label),
              title: retext(change.title),
              detail: retext(change.detail),
              artworkSeed: retext(change.artworkSeed),
            },
      ),
    );
  };

  swapName(prevName, trimmed);

  return queueChange({
    kind: "rename",
    label: `"${prevName}" → "${trimmed}"`,
    title: trimmed,
    detail: `Renamed from "${prevName}"`,
    artwork: playlist.images?.[0]?.url,
    artworkKind: "playlist",
    artworkSeed: trimmed,
    playlistId: playlist.id,
    undo: () => swapName(trimmed, prevName),
    run: async () => {
      if (isSandboxMode() || playlist.id.startsWith("temp_")) return;
      await api.put(`playlists/${playlist.id}`, { json: { name: trimmed } });
    },
  });
};

export const deletePlaylist = (playlist: Playlist): number | null => {
  // A staged playlist has no Spotify counterpart yet: dropping it means dropping its create.
  if (playlist.id.startsWith("temp_")) {
    const create = pendingChanges().find(
      (change) => change.kind === "create" && change.playlistId === playlist.id,
    );
    if (create) {
      undoChange(create.id);
      return null;
    }
  }

  const index = playlists().findIndex((item) => item.id === playlist.id);
  const affectedUris = Object.entries(playlistMembership())
    .filter(([, names]) => names.includes(playlist.name))
    .map(([uri]) => uri);

  setPlaylists((prev) => prev.filter((item) => item.id !== playlist.id));
  for (const uri of affectedUris) forgetMembership(uri, playlist.name);

  return queueChange({
    kind: "delete",
    label: `Delete "${playlist.name}"`,
    title: playlist.name,
    detail: `Delete playlist · ${playlist.tracks?.total ?? 0} track${(playlist.tracks?.total ?? 0) === 1 ? "" : "s"}`,
    artwork: playlist.images?.[0]?.url,
    artworkKind: "playlist",
    artworkSeed: playlist.name,
    playlistId: playlist.id,
    undo: () => {
      setPlaylists((prev) => {
        if (prev.some((item) => item.id === playlist.id)) return prev;
        const next = [...prev];
        const insertAt =
          index >= 0 && index <= next.length ? index : next.length;
        next.splice(insertAt, 0, playlist);
        return next;
      });
      for (const uri of affectedUris) rememberMembership(uri, playlist.name);
    },
    run: async () => {
      if (isSandboxMode() || playlist.id.startsWith("temp_")) return;
      await api.delete(
        `me/library?uris=${encodeURIComponent(`spotify:playlist:${playlist.id}`)}`,
      );
    },
  });
};

export const addTrackToPlaylist = async (
  playlistId: string,
  trackUri: string,
  trackName: string,
  playlistName: string,
): Promise<number | null> => {
  if (rateLimited()) return null;
  if (playlistMembership()[trackUri]?.includes(playlistName)) return null;

  const bump = (delta: number) => adjustPlaylistTotal(playlistId, delta);

  const matchedTrack = likes().find(
    (like) => like.track.uri === trackUri,
  )?.track;

  bump(1);
  rememberMembership(trackUri, playlistName);
  if (matchedTrack) {
    setPlaylistTracks((prev) => {
      const existing = prev[playlistId] ?? [];
      if (existing.some((t) => t.uri === trackUri)) return prev;
      return { ...prev, [playlistId]: [matchedTrack, ...existing] };
    });
  }

  const artists = matchedTrack?.artists.map((artist) => artist.name).join(", ");

  return queueChange({
    kind: "add",
    label: `${trackName} → ${playlistName}`,
    title: trackName,
    detail: artists ? `${artists} → ${playlistName}` : `Add to ${playlistName}`,
    artwork: matchedTrack?.album.images?.[0]?.url,
    artworkKind: "album",
    artworkSeed: trackName,
    playlistId,
    trackUri,
    undo: () => {
      bump(-1);
      forgetMembership(trackUri, playlistName);
      setPlaylistTracks((prev) => {
        const existing = prev[playlistId];
        if (!existing) return prev;
        return {
          ...prev,
          [playlistId]: existing.filter((t) => t.uri !== trackUri),
        };
      });
    },
    run: async () => {
      if (!isSandboxMode()) {
        const targetId = createdPlaylistIds.get(playlistId) ?? playlistId;
        await api
          .post(`playlists/${targetId}/items`, {
            json: { uris: [trackUri] },
          })
          .json();
      }
    },
  });
};

export const removeTrackFromPlaylist = (
  playlist: Playlist,
  track: SandboxTrack,
): number | null => {
  const alreadyQueued = pendingChanges().some(
    (change) =>
      change.kind === "removeFromPlaylist" &&
      change.playlistId === playlist.id &&
      change.trackUri === track.uri,
  );
  if (alreadyQueued) return null;

  const cached = playlistTracks()[playlist.id] ?? [];
  const cacheIndex = cached.findIndex((item) => item.uri === track.uri);

  const bump = (delta: number) => adjustPlaylistTotal(playlist.id, delta);

  // The row stays in place while staged so it can be undone from the same list.
  const unstageCache = () =>
    setPlaylistTracks((prev) => {
      const existing = prev[playlist.id];
      if (!existing) return prev;
      return {
        ...prev,
        [playlist.id]: existing.filter((item) => item.uri !== track.uri),
      };
    });

  const restageCache = () => {
    if (cacheIndex < 0) return;
    setPlaylistTracks((prev) => {
      const existing = prev[playlist.id] ?? [];
      if (existing.some((item) => item.uri === track.uri)) return prev;
      const next = [...existing];
      next.splice(Math.min(cacheIndex, next.length), 0, track);
      return { ...prev, [playlist.id]: next };
    });
  };

  const unstage = () => {
    bump(-1);
    forgetMembership(track.uri, playlist.name);
  };

  const restage = () => {
    bump(1);
    rememberMembership(track.uri, playlist.name);
    restageCache();
  };

  unstage();

  const artists = track.artists.map((artist) => artist.name).join(", ");

  return queueChange({
    kind: "removeFromPlaylist",
    label: `${track.name} ← ${playlist.name}`,
    title: track.name,
    detail: artists
      ? `${artists} · Remove from ${playlist.name}`
      : `Remove from ${playlist.name}`,
    artwork: track.album.images?.[0]?.url,
    artworkKind: "album",
    artworkSeed: track.name,
    playlistId: playlist.id,
    trackUri: track.uri,
    undo: restage,
    run: async () => {
      if (!isSandboxMode()) {
        const targetId = createdPlaylistIds.get(playlist.id) ?? playlist.id;
        await api.delete(`playlists/${targetId}/items`, {
          json: { items: [{ uri: track.uri }] },
        });
      }
      unstageCache();
    },
  });
};
