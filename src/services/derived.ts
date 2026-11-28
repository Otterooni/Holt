import { createMemo, createRoot } from "solid-js";
import {
  getLikes,
  getPlaylists,
  pendingChanges,
  playlistMembership,
  playlistTracks,
} from "./api";
import { searchQuery } from "./search";
import { activeFilter, type TrackFilter } from "./ui";
import type { SandboxTrack } from "../data/sandboxSnapshot";

export const FILTERS: { value: TrackFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unsorted", label: "Unsorted" },
  { value: "queued", label: "Queued" },
];

export const membershipOf = (uri: string) => {
  const names = playlistMembership()[uri];
  return names ?? [];
};

export const {
  libraryTracks,
  visibleLikes,
  filteredPendingChanges,
  likedUriSet,
  sortedCount,
  sortedPercent,
  unsortedCount,
  queuedCount,
  totalRuntime,
  uniqueArtistCount,
  topArtist,
  oldestYear,
  topPlaylist,
} = createRoot(() => {
  const visibleLikes = createMemo(() => {
    const query = searchQuery().toLowerCase().trim();
    const currentFilter = activeFilter();

    return getLikes().filter((like) => {
      const names = membershipOf(like.track.uri);

      if (currentFilter === "unsorted" && names.length > 0) return false;
      if (!query) return true;

      const title = like.track.name.toLowerCase();
      const artists = like.track.artists
        .map((artist) => artist.name.toLowerCase())
        .join(" ");
      return title.includes(query) || artists.includes(query);
    });
  });

  const filteredPendingChanges = createMemo(() => {
    const query = searchQuery().toLowerCase().trim();
    const list = pendingChanges();
    if (!query) return list;
    return list.filter((change) => change.label.toLowerCase().includes(query));
  });

  const likedUriSet = createMemo(
    () => new Set(getLikes().map((like) => like.track.uri)),
  );

  const unsortedCount = createMemo(
    () =>
      getLikes().filter((like) => membershipOf(like.track.uri).length === 0)
        .length,
  );

  const queuedCount = createMemo(() => pendingChanges().length);

  /** Every distinct track in the library: liked songs plus the contents of live playlists. */
  const libraryTracks = createMemo(() => {
    const byUri = new Map<string, SandboxTrack>();

    for (const like of getLikes()) byUri.set(like.track.uri, like.track);

    const livePlaylists = new Set(
      getPlaylists().map((playlist) => playlist.id),
    );
    for (const [playlistId, tracks] of Object.entries(playlistTracks())) {
      if (!livePlaylists.has(playlistId)) continue;
      for (const track of tracks) {
        if (track?.uri && !byUri.has(track.uri)) byUri.set(track.uri, track);
      }
    }

    return [...byUri.values()];
  });

  const sortedCount = createMemo(() =>
    Math.max(0, libraryTracks().length - unsortedCount()),
  );

  const sortedPercent = createMemo(() => {
    const total = libraryTracks().length;
    return total === 0 ? 100 : (sortedCount() / total) * 100;
  });

  const totalRuntime = createMemo(() => {
    const totalMs = libraryTracks().reduce(
      (sum, track) => sum + (track.duration_ms || 0),
      0,
    );
    const totalMin = Math.floor(totalMs / 60_000);
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  });

  const uniqueArtistCount = createMemo(() => {
    const names = new Set<string>();
    for (const track of libraryTracks()) {
      for (const artist of track.artists) {
        if (artist.name) names.add(artist.name);
      }
    }
    return names.size;
  });

  const topArtist = createMemo(() => {
    const counts = new Map<string, number>();
    for (const track of libraryTracks()) {
      const primary = track.artists[0]?.name;
      if (!primary) continue;
      counts.set(primary, (counts.get(primary) ?? 0) + 1);
    }

    let bestName = "—";
    let bestCount = 0;
    for (const [name, count] of counts) {
      if (count > bestCount) {
        bestName = name;
        bestCount = count;
      }
    }
    return { name: bestName, count: bestCount };
  });

  const oldestYear = createMemo(() => {
    let earliest = Infinity;
    for (const like of getLikes()) {
      const time = Date.parse(like.added_at);
      if (!Number.isNaN(time) && time < earliest) earliest = time;
    }
    return Number.isFinite(earliest) ? new Date(earliest).getFullYear() : null;
  });

  const topPlaylist = createMemo(() => {
    let bestName = "—";
    let bestCount = 0;
    for (const playlist of getPlaylists()) {
      const count = playlist.tracks?.total ?? 0;
      if (count > bestCount) {
        bestName = playlist.name;
        bestCount = count;
      }
    }
    return { name: bestName, count: bestCount };
  });

  return {
    libraryTracks,
    visibleLikes,
    filteredPendingChanges,
    likedUriSet,
    sortedCount,
    sortedPercent,
    unsortedCount,
    queuedCount,
    totalRuntime,
    uniqueArtistCount,
    topArtist,
    oldestYear,
    topPlaylist,
  };
});
