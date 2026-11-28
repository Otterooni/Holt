import { Show } from "solid-js";
import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { Artwork } from "./Artwork";
import { FaIcon } from "./FaIcon";
import {
  formatDuration,
  pendingChanges,
  pendingRemovals,
  undoChange,
} from "../services/api";
import type { SandboxTrack } from "../data/sandboxSnapshot";
import { stageTrackRemoval } from "../services/actions";
import { likedUriSet } from "../services/derived";
import { inspectView } from "../services/session";

export const InspectTrackRow = (props: {
  track: SandboxTrack;
  playlistId: string;
  playlistName: string;
}) => {
  const cleaning = () => pendingRemovals().includes(props.track.uri);

  const queuedRemovalId = () =>
    pendingChanges().find(
      (change) =>
        change.kind === "removeFromPlaylist" &&
        change.playlistId === props.playlistId &&
        change.trackUri === props.track.uri,
    )?.id ?? null;

  const queuedFromPlaylist = () => queuedRemovalId() !== null;
  const inLiked = () => likedUriSet().has(props.track.uri);

  const toggleRemoval = () => {
    const staged = queuedRemovalId();
    if (staged !== null) {
      undoChange(staged);
      return;
    }

    stageTrackRemoval(
      { id: props.playlistId, name: props.playlistName },
      props.track,
    );
  };

  return (
    <div class="flex items-center gap-3 border-b border-border/40 px-4 py-2.5 last:border-0">
      <Artwork
        src={props.track.album.images?.[0]?.url}
        alt={props.track.name}
        kind="album"
        seed={props.track.name}
        class="size-9 rounded-md"
      />
      <div class="flex min-w-0 flex-1 flex-col">
        <p
          class="truncate text-sm font-medium"
          classList={{
            "text-faint line-through": cleaning() || queuedFromPlaylist(),
            "text-text": !cleaning() && !queuedFromPlaylist(),
          }}
        >
          {props.track.name}
        </p>
        <p class="truncate text-xs text-faint">
          {props.track.artists.map((artist) => artist.name).join(", ")}
        </p>
      </div>
      <Show when={cleaning()}>
        <span class="font-mono text-xs whitespace-nowrap text-danger">
          Cleaning
        </span>
      </Show>
      <Show when={!cleaning() && inspectView() === "all" && inLiked()}>
        <span class="font-mono text-xs whitespace-nowrap text-faint">
          Liked
        </span>
      </Show>
      <span class="shrink-0 font-mono text-xs text-faint tabular-nums">
        {formatDuration(props.track.duration_ms)}
      </span>

      <Show when={inspectView() === "all"}>
        <button
          type="button"
          onClick={toggleRemoval}
          aria-label={
            queuedFromPlaylist()
              ? `Undo removal of ${props.track.name}`
              : `Remove ${props.track.name} from ${props.playlistName}`
          }
          title={
            queuedFromPlaylist()
              ? "Queued for removal (click to undo)"
              : "Remove from playlist"
          }
          class="flex size-8 shrink-0 items-center justify-center rounded-md border transition-colors"
          classList={{
            "border-danger/35 bg-danger/10 text-danger hover:bg-danger/20":
              queuedFromPlaylist(),
            "border-transparent text-faint hover:border-danger/35 hover:bg-danger/10 hover:text-danger":
              !queuedFromPlaylist(),
          }}
        >
          <FaIcon icon={faTrash} class="size-3.5" />
        </button>
      </Show>
    </div>
  );
};

export default InspectTrackRow;
