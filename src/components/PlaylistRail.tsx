import { For, Show, createMemo } from "solid-js";
import { createDroppable } from "@thisbeyond/solid-dnd";
import { faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import { Artwork } from "./Artwork";
import { FaIcon } from "./FaIcon";
import {
  getPlaylists,
  pendingChanges,
  rateLimited,
  removeAfterAdding,
  setRemoveAfterAdding,
} from "../services/api";
import type { Playlist } from "../services/api";
import { membershipOf } from "../services/derived";
import {
  dragFlags,
  dragStack,
  inspectedPlaylist,
  openCreateModal,
  openInspector,
} from "../services/session";

const PlaylistDropRow = (props: { playlist: Playlist }) => {
  const droppable = createDroppable(props.playlist.id, props.playlist);

  const stack = () => dragStack();
  const dragging = () => stack().length > 0;

  const alreadyIn = createMemo(() => {
    if (!dragging()) return 0;
    return stack().filter((like) =>
      membershipOf(like.track.uri).includes(props.playlist.name),
    ).length;
  });

  const coversAll = () => dragging() && alreadyIn() === stack().length;

  const delta = createMemo(
    () =>
      pendingChanges().filter(
        (change) =>
          change.kind === "add" && change.playlistId === props.playlist.id,
      ).length,
  );

  const dropHint = createMemo(() => {
    if (!dragging()) return null;
    if (coversAll()) return "Already in";
    const fresh = stack().length - alreadyIn();
    return fresh === stack().length
      ? "Drop to add"
      : `Add ${fresh} of ${stack().length}`;
  });

  const total = () => props.playlist.tracks?.total ?? 0;

  return (
    <div
      ref={droppable}
      onClick={() => {
        if (dragFlags.suppressClick) return;
        openInspector(props.playlist);
      }}
      class="group relative flex cursor-pointer items-center gap-2.5 border-b border-border/40 px-2.5 py-2 transition-colors select-none last:border-0"
      classList={{
        "bg-accent/10 ring-1 ring-accent ring-inset":
          droppable.isActiveDroppable,
        "hover:bg-overlay/40": !droppable.isActiveDroppable && !coversAll(),
        "opacity-45": coversAll(),
        "bg-overlay/50": inspectedPlaylist()?.id === props.playlist.id,
      }}
    >
      <Artwork
        src={props.playlist.images?.[0]?.url}
        alt={props.playlist.name}
        kind="playlist"
        seed={props.playlist.name}
        class="size-10 rounded-md"
      />

      <div class="pointer-events-none flex min-w-0 flex-1 flex-col">
        <p class="truncate text-sm font-medium text-text">
          {props.playlist.name}
        </p>
        <p
          class="font-mono text-xs"
          classList={{
            "text-accent": Boolean(dropHint()) && !coversAll(),
            "text-faint": !dropHint(),
            "text-muted": coversAll(),
          }}
        >
          {dropHint() ?? `${total()} track${total() === 1 ? "" : "s"}`}
        </p>
      </div>

      <Show when={coversAll()}>
        <span class="rounded-sm border border-border bg-sunken px-1.5 py-0.5 font-mono text-xs tracking-wide whitespace-nowrap text-faint uppercase">
          Already in
        </span>
      </Show>

      <Show when={!coversAll() && delta() > 0}>
        <span class="font-mono text-xs whitespace-nowrap text-accent">
          +{delta()}
        </span>
      </Show>
    </div>
  );
};

const NewPlaylistRow = () => {
  const droppable = createDroppable("new-playlist", { kind: "new-playlist" });
  const dragging = () => dragStack().length > 0;

  return (
    <button
      type="button"
      ref={droppable}
      onClick={() => openCreateModal()}
      class="flex w-full items-center gap-3 border-b border-border/40 px-3 py-2.5 text-left transition-colors select-none hover:bg-overlay/40"
      classList={{
        "bg-accent/10 ring-1 ring-accent ring-inset":
          droppable.isActiveDroppable,
      }}
    >
      <span class="flex size-10 shrink-0 items-center justify-center rounded-md border border-dashed border-border-subtle text-faint">
        <FaIcon icon={faPlus} class="size-4" />
      </span>
      <span class="pointer-events-none flex min-w-0 flex-1 flex-col">
        <span class="truncate text-sm font-medium text-text">
          {droppable.isActiveDroppable ? "Drop to create it" : "New playlist"}
        </span>
        <span class="font-mono text-xs text-faint">
          <Show
            when={droppable.isActiveDroppable && dragging()}
            fallback={
              <>
                <span class="md:hidden">Tap to create a playlist</span>
                <span class="hidden md:inline">Drop tracks here, or click</span>
              </>
            }
          >
            {`Starts with ${dragStack().length} track${dragStack().length === 1 ? "" : "s"}`}
          </Show>
        </span>
      </span>
    </button>
  );
};

const TrashTarget = () => {
  const droppable = createDroppable("remove-from-likes", {
    kind: "remove-from-likes",
  });
  const count = () => dragStack().length;
  const dragging = () => count() > 0;

  return (
    <div
      ref={droppable}
      class="hidden shrink-0 items-center gap-3 border-t border-border px-3 py-2.5 transition-colors select-none md:flex"
      classList={{
        "bg-danger/10 ring-1 ring-danger ring-inset":
          droppable.isActiveDroppable,
        "bg-surface": !droppable.isActiveDroppable,
      }}
    >
      <span
        class="flex size-10 shrink-0 items-center justify-center rounded-md border border-dashed transition-colors"
        classList={{
          "border-danger text-danger":
            droppable.isActiveDroppable || dragging(),
          "border-border-subtle text-faint":
            !droppable.isActiveDroppable && !dragging(),
        }}
      >
        <FaIcon icon={faTrash} class="size-4" />
      </span>
      <span class="pointer-events-none flex min-w-0 flex-1 flex-col">
        <span
          class="truncate text-sm font-medium transition-colors"
          classList={{
            "text-danger": droppable.isActiveDroppable || dragging(),
            "text-muted": !droppable.isActiveDroppable && !dragging(),
          }}
        >
          {droppable.isActiveDroppable
            ? count() > 1
              ? `Drop to unlike ${count()} tracks`
              : "Drop to unlike track"
            : "Remove from Liked Songs"}
        </span>
        <span class="font-mono text-xs text-faint">
          {dragging()
            ? count() > 1
              ? `Drop ${count()} tracks here to unlike`
              : "Drop here to queue removal"
            : "Drag tracks here to unlike"}
        </span>
      </span>
    </div>
  );
};

export const PlaylistRail = () => (
  <div class="flex min-h-0 w-full flex-1 flex-col md:w-84 md:shrink-0 md:gap-2 xl:w-96">
    <div class="flex h-8 shrink-0 items-center gap-2 px-3 md:px-1">
      <h2 class="font-mono text-xs font-bold tracking-wider whitespace-nowrap text-text uppercase">
        Playlists
      </h2>
      <span class="font-mono text-xs text-faint">{getPlaylists().length}</span>
    </div>

    <aside class="flex min-h-0 flex-1 flex-col overflow-hidden border-border bg-surface md:rounded-xl md:border">
      <div class="hidden h-9 shrink-0 items-center justify-between border-b border-border bg-overlay/35 px-3 font-mono text-xs tracking-wider text-faint uppercase lg:flex">
        <span>Drop targets</span>
        <span>Click to view</span>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto bg-sunken/50">
        <NewPlaylistRow />

        <Show
          when={getPlaylists().length > 0}
          fallback={
            <div class="flex flex-col items-center gap-1 p-6 text-center">
              <p class="text-xs text-muted">
                {rateLimited()
                  ? "Spotify is rate limiting. Try again shortly."
                  : "No writable playlists"}
              </p>
              <p class="font-mono text-xs text-faint">
                Drop a track above to make one
              </p>
            </div>
          }
        >
          <For each={getPlaylists()}>
            {(playlist) => <PlaylistDropRow playlist={playlist} />}
          </For>
        </Show>
      </div>

      <TrashTarget />

      <label class="flex h-10 shrink-0 cursor-pointer items-center justify-between gap-2 border-t border-border bg-surface px-3">
        <span class="font-mono text-xs text-faint">
          Remove from Liked Songs after adding
        </span>
        <span
          class="relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border border-border transition-colors"
          classList={{
            "border-accent/50 bg-accent/30": removeAfterAdding(),
            "bg-sunken": !removeAfterAdding(),
          }}
        >
          <input
            type="checkbox"
            class="sr-only"
            checked={removeAfterAdding()}
            onChange={(event) =>
              setRemoveAfterAdding(event.currentTarget.checked)
            }
          />
          <span
            class="absolute left-0.5 size-3 rounded-full transition-transform"
            classList={{
              "bg-accent": removeAfterAdding(),
              "bg-faint": !removeAfterAdding(),
            }}
            style={{
              transform: removeAfterAdding()
                ? "translateX(12px)"
                : "translateX(0)",
            }}
          />
        </span>
      </label>
    </aside>
  </div>
);

export default PlaylistRail;
