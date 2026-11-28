import { For, Show, createEffect, on, onCleanup, onMount } from "solid-js";
import { DragDropProvider, DragDropSensors } from "@thisbeyond/solid-dnd";
import type { CollisionDetector } from "@thisbeyond/solid-dnd";
import {
  fetchAndStoreLikes,
  fetchAndStorePlaylists,
  fetchAndStoreProfile,
  fetchPlaylistMembership,
  isSandboxMode,
  pendingChanges,
  undoLastChange,
} from "../services/api";
import type { Playlist } from "../services/api";
import { authState, enterSandbox } from "../services/auth";
import {
  addTracksToPlaylist,
  createPlaylistWithTracks,
  unlikeTracks,
} from "../services/actions";
import {
  assignMenu,
  clearSelection,
  closeCreateModal,
  closeInspector,
  dragFlags,
  dragPoint,
  dragStack,
  inspectedPlaylist,
  modalOpen,
  openCreateModal,
  pendingStack,
  previewTrack,
  renamingPlaylist,
  resetSession,
  selected,
  setAssignMenu,
  setConfirmDeletePlaylist,
  setDragPoint,
  setDragStack,
  setLibraryLoading,
  setModalOpen,
  setPendingStack,
  setPreviewTrack,
  setRenamingPlaylist,
  stackFor,
} from "../services/session";
import { pushToast } from "../services/toasts";
import {
  focusSearch,
  mobilePane,
  sandboxEpoch,
  setActiveFilter,
  setMobilePane,
} from "../services/ui";
import { AssignMenu } from "../components/AssignMenu";
import { DragGhost } from "../components/DragGhost";
import { NewPlaylistModal } from "../components/NewPlaylistModal";
import { PlaylistInspector } from "../components/PlaylistInspector";
import { PlaylistRail } from "../components/PlaylistRail";
import { PreviewPlayer } from "../components/PreviewPlayer";
import { SongsPane } from "../components/SongsPane";
import { TelemetryStrip } from "../components/TelemetryStrip";
import { Toasts } from "../components/Toasts";

const pointerWithin: CollisionDetector = (_draggable, droppables) => {
  const point = dragPoint();
  if (!point) return null;

  return (
    droppables.find((droppable) => {
      const { left, top, right, bottom } = droppable.layout;
      return (
        point.x >= left &&
        point.x <= right &&
        point.y >= top &&
        point.y <= bottom
      );
    }) ?? null
  );
};

export const Home = () => {
  const hydrate = async () => {
    if (!authState.isLoggedIn()) enterSandbox();

    try {
      await fetchAndStoreProfile();
      await fetchAndStorePlaylists();
      await fetchAndStoreLikes();
      void fetchPlaylistMembership();
    } catch (error) {
      console.error("Error loading library:", error);
      pushToast("Could not load the library", "error");
    } finally {
      setLibraryLoading(false);
    }
  };

  // Sandbox state is synchronous, so hydrate during setup and skip the empty first paint.
  if (isSandboxMode()) {
    void hydrate();
  } else {
    onMount(() => {
      void hydrate();
    });
  }

  const handleDragStart = ({ draggable }: any) => {
    dragFlags.cancelled = false;
    dragFlags.suppressClick = true;
    setAssignMenu(null);
    setDragStack(stackFor(draggable.id));
  };

  const handleDragEnd = async ({ droppable }: any) => {
    const stack = dragStack();
    setDragStack([]);
    setDragPoint(null);

    setTimeout(() => {
      dragFlags.suppressClick = false;
    }, 0);

    if (dragFlags.cancelled) {
      dragFlags.cancelled = false;
      return;
    }

    if (!droppable || stack.length === 0) return;

    if (droppable.data?.kind === "new-playlist") {
      openCreateModal(stack);
      return;
    }

    if (droppable.data?.kind === "remove-from-likes") {
      await unlikeTracks(stack);
      return;
    }

    await addTracksToPlaylist(droppable.data as Playlist, stack);
  };

  onMount(() => {
    const trackPointer = (event: PointerEvent) => {
      if (dragStack().length > 0) {
        setDragPoint({ x: event.clientX, y: event.clientY });
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (event.key === "/" && !typing) {
        event.preventDefault();
        focusSearch();
        return;
      }

      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "z" &&
        !typing
      ) {
        event.preventDefault();
        const label = undoLastChange();
        pushToast(label ? `Undid ${label}` : "Nothing to undo", "info");
        return;
      }

      if (event.key !== "Escape") return;

      if (assignMenu()) {
        setAssignMenu(null);
        return;
      }

      if (dragStack().length > 0) {
        dragFlags.cancelled = true;
        setDragStack([]);
        setDragPoint(null);
        document.dispatchEvent(
          new PointerEvent("pointerup", {
            bubbles: true,
            pointerId: 1,
            pointerType: "mouse",
            isPrimary: true,
          }),
        );
        return;
      }

      if (renamingPlaylist()) {
        setRenamingPlaylist(false);
        return;
      }

      if (inspectedPlaylist()) {
        setConfirmDeletePlaylist(false);
        closeInspector();
        return;
      }

      if (selected().length > 0) clearSelection();
    };

    const warnUnsaved = (event: BeforeUnloadEvent) => {
      if (isSandboxMode() || pendingChanges().length === 0) return;
      event.preventDefault();
    };

    document.addEventListener("pointermove", trackPointer);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("beforeunload", warnUnsaved);

    onCleanup(() => {
      document.removeEventListener("pointermove", trackPointer);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("beforeunload", warnUnsaved);
    });
  });

  createEffect(
    on(
      sandboxEpoch,
      () => {
        resetSession();
        setActiveFilter("all");
      },
      { defer: true },
    ),
  );

  return (
    <DragDropProvider
      collisionDetector={pointerWithin}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <DragDropSensors>
        <div class="relative mx-auto flex min-h-0 w-full max-w-workbench grow flex-col md:gap-3 md:p-3">
          <TelemetryStrip />

          <div class="flex shrink-0 items-center gap-1 border-b border-border bg-surface p-1.5 md:hidden">
            <For each={["songs", "playlists"] as const}>
              {(pane) => (
                <button
                  type="button"
                  onClick={() => setMobilePane(pane)}
                  class="flex-1 rounded-md px-2.5 py-1.5 font-sans text-xs font-medium tracking-wider whitespace-nowrap uppercase transition-colors"
                  classList={{
                    "bg-overlay font-bold text-text": mobilePane() === pane,
                    "text-faint hover:text-text": mobilePane() !== pane,
                  }}
                >
                  {pane}
                </button>
              )}
            </For>
          </div>

          <div class="flex min-h-0 flex-1 flex-col md:flex-row md:gap-3">
            <div
              class="flex min-h-0 min-w-0 flex-1 flex-col"
              classList={{ "max-md:hidden": mobilePane() === "playlists" }}
            >
              <SongsPane />
            </div>

            <div
              class="flex min-h-0 flex-col md:shrink-0"
              classList={{ "max-md:hidden": mobilePane() === "songs" }}
            >
              <PlaylistRail />
            </div>
          </div>

          <DragGhost />
          <AssignMenu />

          <Show when={previewTrack()}>
            {(track) => (
              <PreviewPlayer
                track={track()}
                onClose={() => setPreviewTrack(null)}
              />
            )}
          </Show>

          <Toasts />
        </div>

        <PlaylistInspector />

        <Show when={modalOpen()}>
          <NewPlaylistModal
            track={pendingStack()[0]?.track ?? null}
            count={pendingStack().length}
            onCancel={closeCreateModal}
            onCreate={async ({ name, description, isPublic }) => {
              const stack = pendingStack();
              await createPlaylistWithTracks(
                name,
                description,
                isPublic,
                stack,
              );
              setModalOpen(false);
              setPendingStack([]);
              clearSelection();
            }}
          />
        </Show>
      </DragDropSensors>
    </DragDropProvider>
  );
};

export default Home;
