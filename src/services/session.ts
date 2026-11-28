import { createSignal } from "solid-js";
import type { LikedTrack, Playlist } from "./api";
import { getLikes } from "./api";
import { visibleLikes } from "./derived";
import { clearToasts } from "./toasts";
import type { PreviewTrack } from "./preview";

export type InspectView = "liked" | "all";

export const dragFlags = { suppressClick: false, cancelled: false };

const [selected, setSelected] = createSignal<string[]>([]);
const [anchor, setAnchor] = createSignal<string | null>(null);
const [dragStack, setDragStack] = createSignal<LikedTrack[]>([]);
const [dragPoint, setDragPoint] = createSignal<{ x: number; y: number } | null>(
  null,
);

const [inspectedPlaylist, setInspectedPlaylist] = createSignal<Playlist | null>(
  null,
);
const [inspectView, setInspectView] = createSignal<InspectView>("liked");
const [loadingInspect, setLoadingInspect] = createSignal(false);
const [confirmDeletePlaylist, setConfirmDeletePlaylist] = createSignal(false);
const [renamingPlaylist, setRenamingPlaylist] = createSignal(false);
const [renameDraft, setRenameDraft] = createSignal("");
const [previewTrack, setPreviewTrack] = createSignal<PreviewTrack | null>(null);

const [modalOpen, setModalOpen] = createSignal(false);
const [pendingStack, setPendingStack] = createSignal<LikedTrack[]>([]);
const [libraryLoading, setLibraryLoading] = createSignal(true);
const [assignMenu, setAssignMenu] = createSignal<{
  uri: string;
  x: number;
  y: number;
} | null>(null);

export {
  selected,
  anchor,
  dragStack,
  dragPoint,
  inspectedPlaylist,
  inspectView,
  loadingInspect,
  confirmDeletePlaylist,
  renamingPlaylist,
  renameDraft,
  previewTrack,
  modalOpen,
  pendingStack,
  assignMenu,
  setInspectView,
  setLoadingInspect,
  setConfirmDeletePlaylist,
  setRenamingPlaylist,
  setRenameDraft,
  setPreviewTrack,
  setModalOpen,
  setPendingStack,
  setAssignMenu,
  setDragStack,
  setDragPoint,
  libraryLoading,
  setLibraryLoading,
  setInspectedPlaylist,
};

export const isSelected = (uri: string) => selected().includes(uri);

export const clearSelection = () => {
  setSelected([]);
  setAnchor(null);
};

export const selectRow = (event: MouseEvent, uri: string) => {
  if (dragFlags.suppressClick) return;

  const list = visibleLikes();
  const anchorUri = anchor();

  if (event.shiftKey && anchorUri) {
    const from = list.findIndex((like) => like.track.uri === anchorUri);
    const to = list.findIndex((like) => like.track.uri === uri);

    if (from !== -1 && to !== -1) {
      const [start, end] = from < to ? [from, to] : [to, from];
      setSelected(list.slice(start, end + 1).map((like) => like.track.uri));
      return;
    }
  }

  if (event.shiftKey || event.metaKey || event.ctrlKey) {
    setSelected((prev) =>
      prev.includes(uri) ? prev.filter((item) => item !== uri) : [...prev, uri],
    );
    setAnchor(uri);
    return;
  }

  const current = selected();
  if (current.length === 1 && current[0] === uri) {
    clearSelection();
    return;
  }

  setSelected([uri]);
  setAnchor(uri);
};

export const stackFor = (uri: string) => {
  const picks = selected();
  const source = picks.length > 1 && picks.includes(uri) ? picks : [uri];
  const byUri = new Map(getLikes().map((like) => [like.track.uri, like]));
  return source
    .map((candidate) => byUri.get(candidate))
    .filter((like): like is LikedTrack => Boolean(like));
};

export const openInspector = (playlist: Playlist) => {
  setConfirmDeletePlaylist(false);
  setRenamingPlaylist(false);
  setInspectView("liked");
  setInspectedPlaylist((current) =>
    current?.id === playlist.id ? null : playlist,
  );
};

export const closeInspector = () => {
  setInspectedPlaylist(null);
  setConfirmDeletePlaylist(false);
  setRenamingPlaylist(false);
};

export const openCreateModal = (stack: LikedTrack[] = []) => {
  setPendingStack(stack);
  setModalOpen(true);
};

export const closeCreateModal = () => {
  setModalOpen(false);
  setPendingStack([]);
};

export const resetSession = () => {
  clearSelection();
  closeInspector();
  setPreviewTrack(null);
  setAssignMenu(null);
  setDragStack([]);
  setDragPoint(null);
  setModalOpen(false);
  setPendingStack([]);
  clearToasts();
};
