import { createMemo, createRoot } from "solid-js";
import {
  getLikes,
  getPlaylists,
  pendingChanges,
  playlistMembership,
} from "./api";
import { searchQuery } from "./search";
import { activeFilter, type TrackFilter } from "./ui";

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

  const sortedCount = createMemo(
    () =>
      getLikes().filter((like) => membershipOf(like.track.uri).length > 0)
        .length,
  );

  const sortedPercent = createMemo(() => {
    const total = getLikes().length;
    return total === 0 ? 0 : (sortedCount() / total) * 100;
  });

  const unsortedCount = createMemo(
    () =>
      getLikes().filter((like) => membershipOf(like.track.uri).length === 0)
        .length,
  );

  const queuedCount = createMemo(() => pendingChanges().length);

  const totalRuntime = createMemo(() => {
    const totalMs = getLikes().reduce(
      (sum, like) => sum + (like.track.duration_ms || 0),
      0,
    );
    const totalMin = Math.floor(totalMs / 60_000);
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  });

  const uniqueArtistCount = createMemo(() => {
    const names = new Set<string>();
    for (const like of getLikes()) {
      for (const artist of like.track.artists) {
        if (artist.name) names.add(artist.name);
      }
    }
    return names.size;
  });

  const topArtist = createMemo(() => {
    const counts = new Map<string, number>();
    for (const like of getLikes()) {
      const primary = like.track.artists[0]?.name;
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
