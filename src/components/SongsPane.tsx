import { For, Show } from "solid-js";
import { activeFilter, setActiveFilter } from "../services/ui";
import { getLikes, rateLimited } from "../services/api";
import {
  FILTERS,
  queuedCount,
  unsortedCount,
  visibleLikes,
} from "../services/derived";
import { unlikeTracks } from "../services/actions";
import { searchQuery } from "../services/search";
import { clearSelection, libraryLoading, selected } from "../services/session";
import { StagedChanges } from "./StagedChanges";
import { TrackRow } from "./TrackRow";

const emptyMessage = () => {
  if (rateLimited()) return "Spotify is rate limiting. Try again shortly.";
  if (searchQuery()) return `Nothing matches "${searchQuery()}"`;
  if (activeFilter() === "unsorted") return "Everything has a home";
  return "No liked songs";
};

export const SongsPane = () => (
  <div class="flex min-h-0 min-w-0 flex-1 flex-col md:gap-2">
    <div class="flex h-8 shrink-0 items-center gap-2.5 px-3 md:px-1">
      <h2 class="font-mono text-xs font-bold tracking-wider whitespace-nowrap text-text uppercase">
        Liked Songs
      </h2>
      <span class="font-mono text-xs text-faint">{getLikes().length}</span>

      <div class="ml-auto flex items-center gap-1">
        <For each={FILTERS}>
          {(item) => (
            <button
              type="button"
              onClick={() => setActiveFilter(item.value)}
              title={
                item.value === "unsorted"
                  ? `${unsortedCount()} unsorted`
                  : item.value === "queued"
                    ? `${queuedCount()} queued`
                    : undefined
              }
              class="rounded-md px-2.5 py-1 font-sans text-xs whitespace-nowrap transition-colors"
              classList={{
                "bg-overlay font-semibold text-text":
                  activeFilter() === item.value,
                "font-medium text-faint hover:text-text":
                  activeFilter() !== item.value,
              }}
            >
              {item.label}
              <Show when={item.value === "unsorted"}>
                <span class="ml-1 text-xs opacity-75">{unsortedCount()}</span>
              </Show>
              <Show when={item.value === "queued" && queuedCount() > 0}>
                <span class="ml-1 text-xs opacity-75">{queuedCount()}</span>
              </Show>
            </button>
          )}
        </For>
      </div>
    </div>

    <section class="flex min-h-0 flex-1 flex-col overflow-hidden border-border bg-surface md:rounded-xl md:border">
      <Show when={activeFilter() !== "queued"} fallback={<StagedChanges />}>
        <div class="hidden h-9 shrink-0 items-center gap-3 border-b border-border bg-overlay/35 px-3 font-mono text-xs tracking-wider text-faint uppercase lg:flex">
          <span class="w-3 shrink-0" />
          <span class="w-10 shrink-0" />
          <span class="min-w-0 flex-1">Track</span>
          <span class="w-44 shrink-0 xl:w-52">Album</span>
          <span class="w-52 shrink-0 xl:w-64">Playlists</span>
          <span class="w-12 shrink-0 text-right">Time</span>
          <span class="w-17 shrink-0" />
        </div>

        <div class="min-h-0 flex-1 overflow-y-auto bg-sunken/50">
          <Show
            when={!libraryLoading()}
            fallback={
              <div class="flex flex-col gap-1 p-2">
                <For each={Array.from({ length: 8 })}>
                  {() => (
                    <div class="h-11 animate-pulse rounded-md bg-overlay/40" />
                  )}
                </For>
              </div>
            }
          >
            <Show
              when={visibleLikes().length > 0}
              fallback={
                <div class="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <p class="text-sm text-muted">{emptyMessage()}</p>
                  <Show when={activeFilter() === "all" && !searchQuery()}>
                    <p class="font-mono text-xs text-faint">
                      Drag a song onto a playlist to sort it
                    </p>
                  </Show>
                </div>
              }
            >
              <For each={visibleLikes()}>
                {(like) => <TrackRow like={like} />}
              </For>
            </Show>
          </Show>
        </div>
      </Show>

      <div class="flex h-10 shrink-0 items-center justify-between gap-2 border-t border-border bg-surface px-3 font-mono text-xs text-faint">
        <Show
          when={selected().length > 0}
          fallback={
            <span class="truncate">
              Shift+Click to multi-select · Drag onto a playlist
            </span>
          }
        >
          <span class="text-accent">
            {selected().length} track{selected().length === 1 ? "" : "s"}{" "}
            selected
          </span>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const picked = getLikes().filter((like) =>
                  selected().includes(like.track.uri),
                );
                void unlikeTracks(picked);
              }}
              class="rounded-md bg-danger px-2.5 py-1 font-sans font-medium text-accent-ink transition-colors hover:bg-danger/90"
            >
              Unlike selected
            </button>
            <button
              type="button"
              onClick={clearSelection}
              class="rounded-md px-1.5 py-0.5 font-sans font-medium text-muted transition-colors hover:bg-overlay hover:text-text"
            >
              Clear
            </button>
          </div>
        </Show>
      </div>
    </section>
  </div>
);

export default SongsPane;
