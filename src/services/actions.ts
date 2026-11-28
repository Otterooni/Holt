import {
  addTrackToPlaylist,
  createPlaylist,
  removeAfterAdding,
  removeFromLikedSongs,
  removeTrackFromPlaylist,
  undoChange,
} from "./api";
import type { LikedTrack, Playlist } from "./api";
import type { SandboxTrack } from "../data/sandboxSnapshot";
import { membershipOf } from "./derived";
import { pushToast } from "./toasts";

export const addTracksToPlaylist = async (
  playlist: Playlist,
  stack: LikedTrack[],
) => {
  const fresh = stack.filter(
    (like) => !membershipOf(like.track.uri).includes(playlist.name),
  );

  if (fresh.length === 0) {
    pushToast(`Already in "${playlist.name}"`, "info");
    return;
  }

  const ids: number[] = [];

  for (const like of fresh) {
    const changeId = await addTrackToPlaylist(
      playlist.id,
      like.track.uri,
      like.track.name,
      playlist.name,
    );
    if (changeId !== null) ids.push(changeId);

    if (removeAfterAdding()) {
      const removalId = await removeFromLikedSongs(like.track.uri);
      if (removalId !== null) ids.push(removalId);
    }
  }

  const count = fresh.length;
  pushToast(
    `${count} track${count === 1 ? "" : "s"} → "${playlist.name}"`,
    "success",
    ids.length > 0 ? () => ids.forEach((id) => undoChange(id)) : undefined,
  );
};

export const unlikeTracks = async (stack: LikedTrack[]) => {
  const ids: number[] = [];

  for (const like of stack) {
    const removalId = await removeFromLikedSongs(like.track.uri);
    if (removalId !== null) ids.push(removalId);
  }

  if (ids.length === 0) {
    pushToast("Nothing to unlike", "info");
    return;
  }

  const count = ids.length;
  pushToast(
    `${count} track${count === 1 ? "" : "s"} queued to unlike`,
    "success",
    () => ids.forEach((id) => undoChange(id)),
  );
};

export const cleanupLikedTracks = async (
  stack: LikedTrack[],
  playlistName: string,
) => {
  if (stack.length === 0) return;

  const ids: number[] = [];
  for (const like of stack) {
    const removalId = await removeFromLikedSongs(like.track.uri);
    if (removalId !== null) ids.push(removalId);
  }

  if (ids.length === 0) return;

  pushToast(
    `Queued cleanup of ${ids.length} liked track${ids.length === 1 ? "" : "s"} from "${playlistName}"`,
    "success",
    () => [...ids].reverse().forEach((id) => undoChange(id)),
  );
};

export const stageTrackRemoval = (playlist: Playlist, track: SandboxTrack) => {
  const changeId = removeTrackFromPlaylist(playlist, track);
  if (changeId === null) return;

  pushToast(`Remove ${track.name} from "${playlist.name}"`, "success", () =>
    undoChange(changeId),
  );
};

export const createPlaylistWithTracks = async (
  name: string,
  description: string,
  isPublic: boolean,
  stack: LikedTrack[],
) => {
  const { playlist: created, changeId } = await createPlaylist(
    name,
    description,
    isPublic,
  );

  const undoIds = [changeId];

  for (const like of stack) {
    const addId = await addTrackToPlaylist(
      created.id,
      like.track.uri,
      like.track.name,
      created.name,
    );
    if (addId !== null) undoIds.push(addId);

    if (removeAfterAdding()) {
      const removalId = await removeFromLikedSongs(like.track.uri);
      if (removalId !== null) undoIds.push(removalId);
    }
  }

  pushToast(
    `Created "${name}"${stack.length ? ` and queued ${stack.length} track${stack.length === 1 ? "" : "s"}` : ""}`,
    "success",
    () => [...undoIds].reverse().forEach((id) => undoChange(id)),
  );
};
