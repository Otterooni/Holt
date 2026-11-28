import { For, Show } from "solid-js";
import { createDraggable } from "@thisbeyond/solid-dnd";
import {
  faGripVertical,
  faPlay,
  faPlus,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { Artwork } from "./Artwork";
import { FaIcon } from "./FaIcon";
import {
  formatDuration,
  pendingChanges,
  pendingRemovals,
  undoChange,
} from "../services/api";
import type { LikedTrack } from "../services/api";
import { unlikeTracks } from "../services/actions";
import { membershipOf } from "../services/derived";
import {
  isSelected,
  previewTrack,
  selectRow,
  setAssignMenu,
  setPreviewTrack,
} from "../services/session";

export const TrackRow = (props: { like: LikedTrack }) => {
  const uri = props.like.track.uri;
  const draggable = createDraggable(uri, props.like.track);

  const removing = () => pendingRemovals().includes(uri);
  const names = () => membershipOf(uri);

  const openAssign = (event: MouseEvent) => {
    event.stopPropagation();
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    setAssignMenu({ uri, x: rect.right, y: rect.bottom + 4 });
  };

  const openPreview = (event: MouseEvent) => {
    event.stopPropagation();
    setPreviewTrack({
      id: props.like.track.id,
      name: props.like.track.name,
      artist: props.like.track.artists.map((artist) => artist.name).join(", "),
      artwork: props.like.track.album.images?.[0]?.url,
    });
  };

  const toggleUnlike = (event: MouseEvent) => {
    event.stopPropagation();
    if (!removing()) {
      void unlikeTracks([props.like]);
      return;
    }

    const match = pendingChanges().find(
      (change) => change.kind === "remove" && change.trackUri === uri,
    );
    if (match) undoChange(match.id);
  };

  return (
    <div
      ref={(element) => {
        element.addEventListener("pointerdown", (event) => {
          if (event.pointerType === "touch" || window.innerWidth < 768) {
            event.stopImmediatePropagation();
          }
        });
        draggable(element, () => ({ skipTransform: true }));
      }}
      onClick={(event) => selectRow(event, uri)}
      class="group relative flex touch-pan-y items-center gap-3 border-b border-border/40 px-3 py-2 transition-colors select-none last:border-0 hover:bg-overlay/40 md:cursor-grab md:touch-none md:active:cursor-grabbing"
      classList={{
        "bg-accent/10": isSelected(uri),
        "ring-1 ring-accent/25 ring-inset": isSelected(uri),
      }}
    >
      <span class="hidden w-3 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100 md:inline-flex">
        <FaIcon icon={faGripVertical} class="size-3.5" />
      </span>

      <div class="relative size-10 shrink-0">
        <Artwork
          src={props.like.track.album.images?.[0]?.url}
          alt={props.like.track.name}
          kind="album"
          seed={props.like.track.name}
          class="size-10 rounded-md"
        />
        <button
          type="button"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={openPreview}
          aria-label={`Preview ${props.like.track.name}`}
          title="Preview track"
          class="absolute inset-0 flex items-center justify-center rounded-md bg-sunken/70 text-text opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
          classList={{
            "opacity-100 ring-1 ring-accent":
              previewTrack()?.id === props.like.track.id,
          }}
        >
          <FaIcon icon={faPlay} class="size-3.5 text-accent" />
        </button>
      </div>

      <div class="pointer-events-none flex min-w-0 flex-1 flex-col">
        <p
          class="truncate text-sm font-medium"
          classList={{
            "text-faint line-through": removing(),
            "text-text": !removing(),
          }}
        >
          {props.like.track.name}
        </p>
        <p class="truncate text-xs text-faint">
          {props.like.track.artists.map((artist) => artist.name).join(", ") ||
            "Unknown Artist"}
        </p>
      </div>

      <p class="pointer-events-none hidden w-44 shrink-0 truncate text-xs text-muted lg:block xl:w-52">
        {props.like.track.album.name}
      </p>

      <div class="pointer-events-none hidden w-52 shrink-0 items-center gap-1 overflow-hidden lg:flex xl:w-64">
        <Show
          when={names().length > 0}
          fallback={<span class="font-mono text-xs text-faint/60">—</span>}
        >
          <For each={names().slice(0, 2)}>
            {(name) => (
              <span class="max-w-36 shrink-0 truncate rounded-sm border border-border bg-overlay/70 px-1.5 py-0.5 font-mono text-xs whitespace-nowrap text-muted">
                {name}
              </span>
            )}
          </For>
          <Show when={names().length > 2}>
            <span class="shrink-0 rounded-sm border border-border bg-overlay/70 px-1.5 py-0.5 font-mono text-xs whitespace-nowrap text-muted">
              +{names().length - 2}
            </span>
          </Show>
        </Show>
      </div>

      <div class="flex w-12 shrink-0 items-center justify-end">
        <span class="font-mono text-xs text-faint tabular-nums">
          {formatDuration(props.like.track.duration_ms)}
        </span>
      </div>

      <div class="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={openAssign}
          aria-label={`Add ${props.like.track.name} to a playlist`}
          title="Add to playlist"
          class="flex size-8 shrink-0 items-center justify-center rounded-md border border-transparent text-faint transition-colors hover:border-border hover:bg-overlay hover:text-accent"
        >
          <FaIcon icon={faPlus} class="size-3.5" />
        </button>
        <button
          type="button"
          onClick={toggleUnlike}
          aria-label={
            removing()
              ? `Undo unlike for ${props.like.track.name}`
              : `Unlike ${props.like.track.name}`
          }
          title={
            removing()
              ? "Queued to unlike (click to undo)"
              : "Remove from Liked Songs"
          }
          class="flex size-8 shrink-0 items-center justify-center rounded-md border transition-colors"
          classList={{
            "border-danger/35 bg-danger/10 text-danger hover:bg-danger/20":
              removing(),
            "border-transparent text-faint hover:border-danger/35 hover:bg-danger/10 hover:text-danger":
              !removing(),
          }}
        >
          <FaIcon icon={faTrash} class="size-3.5" />
        </button>
      </div>
    </div>
  );
};

export default TrackRow;
