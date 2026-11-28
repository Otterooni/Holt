import {
  allocateChangeId,
  createdPlaylistIds,
  pendingChanges,
  setPendingChanges,
} from "./state";
import { api, isSandboxMode } from "./client";
import type { PendingChange } from "./types";

const PACE_MS = 150;
const PLAYLIST_ITEM_CHUNK = 100;
const LIBRARY_CHUNK = 40;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const chunk = <T>(items: T[], size: number): T[][] => {
  const batches: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    batches.push(items.slice(index, index + size));
  }
  return batches;
};

const groupBy = <T>(items: T[], key: (item: T) => string) => {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const groupKey = key(item);
    const group = groups.get(groupKey);
    if (group) group.push(item);
    else groups.set(groupKey, [item]);
  }
  return groups;
};

const resolvePlaylistId = (change: PendingChange) =>
  createdPlaylistIds.get(change.playlistId ?? "") ?? change.playlistId ?? "";

const trackUris = (changes: PendingChange[]) =>
  changes
    .map((change) => change.trackUri)
    .filter((uri): uri is string => Boolean(uri));

const libraryQuery = (uris: string[]) =>
  `me/library?uris=${uris.map((uri) => encodeURIComponent(uri)).join(",")}`;

export const queueChange = (change: Omit<PendingChange, "id">) => {
  const id = allocateChangeId();
  setPendingChanges((prev) => [...prev, { ...change, id }]);
  return id;
};

export const undoLastChange = () => {
  const last = pendingChanges().at(-1);
  if (!last) return null;

  last.undo();
  setPendingChanges((prev) => prev.filter((item) => item.id !== last.id));
  return last.label;
};

export const undoChange = (id: number) => {
  const change = pendingChanges().find((item) => item.id === id);
  if (!change) return null;

  change.undo();
  setPendingChanges((prev) => prev.filter((item) => item.id !== id));
  return change.label;
};

export const discardChanges = () => {
  for (const change of [...pendingChanges()].reverse()) {
    // A cascading undo (create → staged adds) may already have removed this one.
    if (!pendingChanges().some((item) => item.id === change.id)) continue;
    change.undo();
  }
  setPendingChanges([]);
  createdPlaylistIds.clear();
};

/**
 * Writes the staged queue in causal order, batching by endpoint. Each batch is popped as it
 * lands, so a failure part-way leaves only the unwritten remainder staged for a retry.
 */
export const applyChanges = async (): Promise<number> => {
  const queued = [...pendingChanges()];
  if (queued.length === 0) return 0;

  const sandbox = isSandboxMode();
  let issued = 0;

  const pace = async () => {
    if (sandbox) return;
    if (issued > 0) await wait(PACE_MS);
    issued += 1;
  };

  const settle = (changes: PendingChange[], commit?: () => void) => {
    commit?.();
    const ids = new Set(changes.map((change) => change.id));
    setPendingChanges((prev) => prev.filter((change) => !ids.has(change.id)));
  };

  const settleEach = (changes: PendingChange[]) => {
    for (const change of changes) change.commit?.();
  };

  const byKind = (kind: PendingChange["kind"]) =>
    queued.filter((change) => change.kind === kind);

  // 1. create — later phases resolve temp ids through createdPlaylistIds
  for (const change of byKind("create")) {
    await pace();
    await change.write?.();
    settle([change], change.commit);
  }

  // 2. rename — lands before adds so a staged playlist keeps its new name
  for (const change of byKind("rename")) {
    await pace();
    await change.write?.();
    settle([change], change.commit);
  }

  // 3. add — one request per playlist per 100 tracks
  for (const [playlistId, group] of groupBy(byKind("add"), resolvePlaylistId)) {
    for (const batch of chunk(group, PLAYLIST_ITEM_CHUNK)) {
      await pace();
      if (!sandbox) {
        await api
          .post(`playlists/${playlistId}/items`, {
            json: { uris: trackUris(batch) },
          })
          .json();
      }
      settle(batch, () => settleEach(batch));
    }
  }

  // 4. remove from playlist — one request per playlist per 100 tracks
  for (const [playlistId, group] of groupBy(
    byKind("removeFromPlaylist"),
    resolvePlaylistId,
  )) {
    for (const batch of chunk(group, PLAYLIST_ITEM_CHUNK)) {
      await pace();
      if (!sandbox) {
        await api.delete(`playlists/${playlistId}/items`, {
          json: { items: trackUris(batch).map((uri) => ({ uri })) },
        });
      }
      settle(batch, () => settleEach(batch));
    }
  }

  // 5. unlike — me/library takes 40 uris per call
  for (const batch of chunk(byKind("remove"), LIBRARY_CHUNK)) {
    await pace();
    if (!sandbox) await api.delete(libraryQuery(trackUris(batch)));
    settle(batch, () => settleEach(batch));
  }

  // 6. delete playlist — same endpoint, playlist uris
  for (const batch of chunk(byKind("delete"), LIBRARY_CHUNK)) {
    await pace();
    if (!sandbox) {
      const uris = batch.map(
        (change) => `spotify:playlist:${change.playlistId}`,
      );
      await api.delete(libraryQuery(uris));
    }
    settle(batch, () => settleEach(batch));
  }

  // Every temp playlist now has its real id; later adds resolve through playlists().
  createdPlaylistIds.clear();
  return queued.length;
};
