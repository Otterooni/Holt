import { For, Show, createMemo } from "solid-js";
import { faPen, faTrash, faXmark } from "@fortawesome/free-solid-svg-icons";
import { Artwork } from "./Artwork";
import { Button } from "./Button";
import { FaIcon } from "./FaIcon";
import { DeletePlaylistPanel } from "./DeletePlaylistPanel";
import { InspectTrackRow } from "./InspectTrackRow";
import {
  fetchPlaylistTracks,
  getLikes,
  getPlaylists,
  isSandboxMode,
  pendingRemovals,
  playlistTracks,
  renamePlaylist,
  undoChange,
} from "../services/api";
import type { Playlist } from "../services/api";
import { cleanupLikedTracks } from "../services/actions";
import { membershipOf } from "../services/derived";
import {
  closeInspector,
  inspectView,
  inspectedPlaylist,
  loadingInspect,
  renameDraft,
  renamingPlaylist,
  setInspectView,
  setInspectedPlaylist,
  setLoadingInspect,
  setRenameDraft,
  setRenamingPlaylist,
} from "../services/session";
import { pushToast } from "../services/toasts";

export const PlaylistInspector = () => {
  const playlist = createMemo(() => {
    const open = inspectedPlaylist();
    if (!open) return null;
    return getPlaylists().find((item) => item.id === open.id) ?? open;
  });

  const likedTracks = createMemo(() => {
    const open = inspectedPlaylist();
    if (!open) return [];
    return getLikes().filter((like) =>
      membershipOf(like.track.uri).includes(open.name),
    );
  });

  const allTracks = createMemo(() => {
    const open = playlist();
    if (!open) return [];
    const cached = playlistTracks()[open.id];
    if (cached && cached.length > 0) return cached;
    return likedTracks().map((like) => like.track);
  });

  const cleanable = createMemo(() => {
    const queued = new Set(pendingRemovals());
    return likedTracks().filter((like) => !queued.has(like.track.uri));
  });

  const visibleTracks = createMemo(() =>
    inspectView() === "liked"
      ? likedTracks().map((like) => like.track)
      : allTracks(),
  );

  const commitRename = (target: Playlist) => {
    const trimmed = renameDraft().trim();
    setRenamingPlaylist(false);
    if (!trimmed || trimmed === target.name) return;

    const changeId = renamePlaylist(target, trimmed);
    if (changeId === null) return;

    setInspectedPlaylist({ ...target, name: trimmed });
    pushToast(`Renamed "${target.name}" → "${trimmed}"`, "success", () => {
      undoChange(changeId);
      setInspectedPlaylist((current) =>
        current?.id === target.id ? { ...current, name: target.name } : current,
      );
    });
  };

  const switchView = async (view: "liked" | "all") => {
    setInspectView(view);
    const open = playlist();
    if (view !== "all" || !open || isSandboxMode()) return;
    if ((playlistTracks()[open.id]?.length ?? 0) > 0) return;

    setLoadingInspect(true);
    try {
      await fetchPlaylistTracks(open.id);
    } catch (error) {
      console.error("Could not load playlist tracks:", error);
      pushToast("Could not load full playlist", "error");
    } finally {
      setLoadingInspect(false);
    }
  };

  return (
    <Show when={playlist()}>
      {(open) => (
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-sunken/70 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeInspector();
          }}
        >
          <div class="flex max-h-5/6 w-full max-w-lg animate-pop-in flex-col overflow-hidden rounded-xl border border-border bg-surface md:max-h-3/4">
            <div class="flex shrink-0 items-center gap-3 border-b border-border bg-overlay/40 px-4 py-3">
              <Artwork
                src={open().images?.[0]?.url}
                alt={open().name}
                kind="playlist"
                seed={open().name}
                class="size-11 rounded-lg"
              />
              <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                <Show
                  when={renamingPlaylist()}
                  fallback={
                    <div class="flex items-center gap-1.5">
                      <h2 class="truncate text-base font-semibold text-text">
                        {open().name}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setRenameDraft(open().name);
                          setRenamingPlaylist(true);
                        }}
                        title="Rename playlist"
                        aria-label="Rename playlist"
                        class="flex size-6 shrink-0 items-center justify-center rounded-md text-faint transition-colors hover:bg-overlay hover:text-text"
                      >
                        <FaIcon icon={faPen} class="size-3" />
                      </button>
                    </div>
                  }
                >
                  <form
                    class="flex items-center gap-1.5"
                    onSubmit={(event) => {
                      event.preventDefault();
                      commitRename(open());
                    }}
                  >
                    <input
                      ref={(element) => queueMicrotask(() => element.select())}
                      type="text"
                      maxLength={100}
                      value={renameDraft()}
                      onInput={(event) =>
                        setRenameDraft(event.currentTarget.value)
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          event.stopPropagation();
                          setRenamingPlaylist(false);
                        }
                      }}
                      class="min-w-0 flex-1 rounded-md border border-accent bg-sunken px-2 py-1 text-sm font-medium text-text focus:outline-none"
                    />
                    <Button
                      text="Save"
                      tone="primary"
                      size="sm"
                      type="submit"
                    />
                    <Button
                      text="Cancel"
                      tone="quiet"
                      size="sm"
                      onClick={() => setRenamingPlaylist(false)}
                    />
                  </form>
                </Show>
                <p class="font-mono text-xs text-faint">
                  {open().tracks?.total ?? 0} total · {likedTracks().length} in
                  your liked songs
                </p>
              </div>
              <Show when={!renamingPlaylist()}>
                <Button
                  tone="quiet"
                  size="sm"
                  title="Close"
                  onClick={closeInspector}
                >
                  <FaIcon icon={faXmark} class="size-3.5" />
                </Button>
              </Show>
            </div>

            <div class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-overlay/20 px-4 py-2">
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void switchView("liked")}
                  class="rounded-md px-2.5 py-1 font-sans text-xs whitespace-nowrap transition-colors"
                  classList={{
                    "bg-overlay font-semibold text-text":
                      inspectView() === "liked",
                    "font-medium text-faint hover:text-text":
                      inspectView() !== "liked",
                  }}
                >
                  In liked ({likedTracks().length})
                </button>
                <button
                  type="button"
                  onClick={() => void switchView("all")}
                  class="rounded-md px-2.5 py-1 font-sans text-xs whitespace-nowrap transition-colors"
                  classList={{
                    "bg-overlay font-semibold text-text":
                      inspectView() === "all",
                    "font-medium text-faint hover:text-text":
                      inspectView() !== "all",
                  }}
                >
                  Entire playlist ({allTracks().length})
                </button>
              </div>

              <Show
                when={cleanable().length > 0}
                fallback={
                  <Show when={likedTracks().length > 0}>
                    <span class="font-mono text-xs text-faint">
                      All {likedTracks().length} queued to clean
                    </span>
                  </Show>
                }
              >
                <Button
                  tone="danger"
                  size="sm"
                  title="Queue removal of these tracks from Liked Songs since they're already saved in this playlist"
                  onClick={() =>
                    void cleanupLikedTracks(cleanable(), open().name)
                  }
                >
                  <FaIcon icon={faTrash} class="size-3" />
                  Clean up {cleanable().length} liked
                </Button>
              </Show>
            </div>

            <div class="flex min-h-0 flex-1 flex-col overflow-y-auto bg-sunken/50">
              <Show
                when={!loadingInspect()}
                fallback={
                  <div class="flex flex-col gap-1.5 p-4">
                    <For each={Array.from({ length: 5 })}>
                      {() => (
                        <div class="h-11 animate-pulse rounded-md bg-overlay/40" />
                      )}
                    </For>
                  </div>
                }
              >
                <Show
                  when={visibleTracks().length > 0}
                  fallback={
                    <div class="flex flex-col items-center gap-1 p-10 text-center">
                      <p class="text-sm text-muted">
                        {inspectView() === "liked"
                          ? "None of your liked songs are in this playlist yet"
                          : "No tracks cached for this playlist"}
                      </p>
                      <p class="font-mono text-xs text-faint">
                        Drag tracks onto "{open().name}" to add them
                      </p>
                    </div>
                  }
                >
                  <For each={visibleTracks()}>
                    {(track) => (
                      <InspectTrackRow
                        track={track}
                        playlistId={open().id}
                        playlistName={open().name}
                      />
                    )}
                  </For>
                </Show>
              </Show>
            </div>

            <DeletePlaylistPanel playlist={open()} />
          </div>
        </div>
      )}
    </Show>
  );
};

export default PlaylistInspector;
