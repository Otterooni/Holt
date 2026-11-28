import { Show } from "solid-js";
import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { Button } from "./Button";
import { FaIcon } from "./FaIcon";
import { deletePlaylist, undoChange } from "../services/api";
import type { Playlist } from "../services/api";
import {
  closeInspector,
  confirmDeletePlaylist,
  setConfirmDeletePlaylist,
} from "../services/session";
import { pushToast } from "../services/toasts";

export const DeletePlaylistPanel = (props: { playlist: Playlist }) => {
  const total = () => props.playlist.tracks?.total ?? 0;

  const stageDeletion = () => {
    const target = props.playlist;
    const changeId = deletePlaylist(target);
    closeInspector();
    pushToast(
      changeId === null
        ? `Discarded unsaved playlist "${target.name}"`
        : `Queued deletion of "${target.name}"`,
      "info",
      changeId === null ? undefined : () => undoChange(changeId),
    );
  };

  return (
    <div class="shrink-0 border-t border-border bg-overlay/30 p-3">
      <Show
        when={confirmDeletePlaylist()}
        fallback={
          <div class="flex items-center justify-between gap-3">
            <span class="font-mono text-xs text-faint">
              Changes stay staged until you apply
            </span>
            <Button
              tone="danger"
              size="sm"
              onClick={() => setConfirmDeletePlaylist(true)}
            >
              <FaIcon icon={faTrash} class="size-3" />
              Delete playlist
            </Button>
          </div>
        }
      >
        <div class="flex flex-col gap-3 rounded-lg border border-danger/50 bg-danger/10 p-3">
          <div class="flex flex-col gap-1">
            <span class="font-mono text-xs font-semibold tracking-wider text-danger uppercase">
              [Warning] Destructive action
            </span>
            <p class="text-sm/snug text-text">
              Queue deletion of{" "}
              <span class="font-semibold">"{props.playlist.name}"</span> (
              {total()} track{total() === 1 ? "" : "s"})?
            </p>
            <p class="text-xs text-muted">
              Applying changes will remove this playlist from your Spotify
              library. You can still undo it from Pending changes before
              applying.
            </p>
          </div>
          <div class="flex items-center justify-end gap-2">
            <Button
              text="Cancel"
              tone="quiet"
              size="sm"
              onClick={() => setConfirmDeletePlaylist(false)}
            />
            <Button
              text="Queue playlist deletion"
              tone="danger"
              size="sm"
              onClick={stageDeletion}
            />
          </div>
        </div>
      </Show>
    </div>
  );
};

export default DeletePlaylistPanel;
