import { sandboxSnapshot } from "../../data/sandboxSnapshot";
import type { SandboxTrack } from "../../data/sandboxSnapshot";
import { api, isSandboxMode, rateLimited } from "./client";
import {
  clonePlaylist,
  cloneProfile,
  streamSandboxLikes,
  streamSandboxMembership,
} from "./sandbox";
import {
  beginSandboxLoad,
  currentSandboxLoad,
  getUserId,
  playlistTracks,
  playlists,
  setLikes,
  setPlaylistMembership,
  setPlaylistTracks,
  setPlaylists,
  setProfile,
} from "./state";
import type {
  LikedTrack,
  Playlist,
  PlaylistItemTrack,
  PlaylistItemsPage,
  Profile,
} from "./types";

export const fetchAndStoreProfile = async () => {
  if (rateLimited()) return;

  if (isSandboxMode()) {
    setProfile(cloneProfile(sandboxSnapshot.profile));
    return;
  }

  const data: Profile = await api.get("me").json();
  setProfile(data);
};

const trackTotal = (playlist: Playlist) => {
  const total = playlist.items?.total ?? playlist.tracks?.total;
  return typeof total === "number" ? total : 0;
};

export const fetchAndStorePlaylists = async () => {
  if (rateLimited()) return;

  if (isSandboxMode()) {
    setPlaylists(sandboxSnapshot.playlists.map(clonePlaylist));
    return;
  }

  const collected: Playlist[] = [];
  let offset = 0;

  while (true) {
    const data: { items?: Playlist[]; next?: string | null } = await api
      .get(`me/playlists?offset=${offset}&limit=50`)
      .json();

    collected.push(
      ...(data.items ?? [])
        .filter(
          (playlist) =>
            playlist.owner?.id === getUserId() ||
            playlist.collaborative === true,
        )
        .map((playlist) => ({
          ...playlist,
          tracks: { total: trackTotal(playlist) },
        })),
    );

    if (!data.next) break;
    offset += 50;
  }

  setPlaylists(collected);
};

export const fetchAndStoreLikes = async () => {
  if (rateLimited()) return;

  if (isSandboxMode()) {
    const token = beginSandboxLoad();
    void streamSandboxLikes(token);
    return;
  }

  const collected: LikedTrack[] = [];
  let offset = 0;

  while (true) {
    const data: { items?: LikedTrack[]; next?: string | null } = await api
      .get(`me/tracks?offset=${offset}&limit=50`)
      .json();

    collected.push(...(data.items ?? []).filter((item) => item.track));

    if (!data.next) break;
    offset += 50;
  }

  setLikes(collected);
};

const ITEMS_FIELDS =
  "items(item(id,uri,name,duration_ms,artists(name),album(name,images))),next";

const toPlaylistTrack = (
  item: PlaylistItemTrack | null | undefined,
): SandboxTrack | null => {
  if (!item?.uri) return null;

  return {
    id: item.id ?? item.uri,
    uri: item.uri,
    name: item.name ?? "",
    artists: (item.artists ?? []).map((artist) => ({
      name: artist?.name ?? "",
    })),
    album: {
      name: item.album?.name ?? "",
      images: (item.album?.images ?? []).map((image) => ({
        url: image?.url ?? "",
      })),
    },
    duration_ms: item.duration_ms ?? 0,
  };
};

export const fetchPlaylistMembership = async () => {
  if (rateLimited()) return;

  if (isSandboxMode()) {
    const token = currentSandboxLoad();
    void streamSandboxMembership(token);
    return;
  }

  for (const playlist of playlists()) {
    try {
      const uris: string[] = [];
      const tracks: SandboxTrack[] = [];
      let offset = 0;

      while (true) {
        const path = `playlists/${playlist.id}/items?offset=${offset}&limit=100`;
        const data = await api
          .get(`${path}&fields=${ITEMS_FIELDS}`)
          .json<PlaylistItemsPage>()
          .catch(() => api.get(path).json<PlaylistItemsPage>());

        for (const entry of data.items ?? []) {
          const track = toPlaylistTrack(entry?.item);
          if (!track) continue;
          uris.push(track.uri);
          tracks.push(track);
        }

        if (!data.next) break;
        offset += 100;
      }

      // The items call already carries the tracks, so the inspector never refetches.
      if (tracks.length > 0) {
        setPlaylistTracks((prev) => ({ ...prev, [playlist.id]: tracks }));
      }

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
    } catch (err) {
      console.error(`Could not read items of "${playlist.name}"`, err);
      return;
    }
  }
};

export const fetchPlaylistTracks = async (
  playlistId: string,
): Promise<SandboxTrack[]> => {
  const cached = playlistTracks()[playlistId];
  if (isSandboxMode() || playlistId.startsWith("temp_")) {
    return cached ?? [];
  }
  if (cached && cached.length > 0) return cached;
  if (rateLimited()) return [];

  const collected: SandboxTrack[] = [];
  let offset = 0;

  type PlaylistTracksPage = {
    items?: { item?: SandboxTrack; track?: SandboxTrack }[];
    next?: string | null;
  };

  while (true) {
    const path = `playlists/${playlistId}/items?offset=${offset}&limit=100`;
    const data = await api
      .get(path)
      .json<PlaylistTracksPage>()
      .catch(() =>
        api
          .get(`playlists/${playlistId}/tracks?offset=${offset}&limit=100`)
          .json<PlaylistTracksPage>(),
      );

    for (const entry of data.items ?? []) {
      const track = entry?.item ?? entry?.track;
      if (track?.uri) collected.push(track);
    }

    if (!data.next) break;
    offset += 100;
  }

  setPlaylistTracks((prev) => ({ ...prev, [playlistId]: collected }));
  return collected;
};

export {
  forgetMembership,
  getLikes,
  getPlaylists,
  getUserDisplayName,
  getUserId,
  getUserProfileImage,
  rememberMembership,
} from "./state";
