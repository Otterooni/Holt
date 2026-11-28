import {
  allocateChangeId,
  createdPlaylistIds,
  pendingChanges,
  setPendingChanges,
} from "./state";
import type { PendingChange } from "./types";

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

export const applyChanges = async (): Promise<number> => {
  const queued = [...pendingChanges()];

  for (const change of queued) {
    await change.run();
    setPendingChanges((prev) => prev.filter((item) => item.id !== change.id));
  }

  // Every temp playlist now has its real id; later adds resolve through playlists().
  createdPlaylistIds.clear();
  return queued.length;
};
