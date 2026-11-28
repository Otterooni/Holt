import { For, Show } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { faSpotify } from "@fortawesome/free-brands-svg-icons";
import { faArrowRightToBracket } from "@fortawesome/free-solid-svg-icons";
import { matchesLoginEasterEgg } from "../data/easterEggs";
import { activeFilter, setActiveFilter } from "../services/ui";
import { getLikes, rateLimited } from "../services/api";
import { isSandbox } from "../services/auth";
import {
  FILTERS,
  queuedCount,
  unsortedCount,
  visibleLikes,
} from "../services/derived";
import { unlikeTracks } from "../services/actions";
import { searchQuery, setSearchQuery } from "../services/search";
import { clearSelection, libraryLoading, selected } from "../services/session";
import { FaIcon } from "./FaIcon";
import { StagedChanges } from "./StagedChanges";
import { TrackRow } from "./TrackRow";

const showLoginEasterEgg = () =>
  isSandbox() && matchesLoginEasterEgg(searchQuery());

const emptyMessage = () => {
  if (rateLimited()) return "Spotify is rate limiting. Try again shortly.";
  if (searchQuery()) return `Nothing matches "${searchQuery()}"`;
  if (activeFilter() === "unsorted") return "Everything has a home";
  return "No liked songs";
};

const LoginEasterEggRow = () => {
  const navigate = useNavigate();

  const openLogin = () => {
    setSearchQuery("");
    navigate("/login");
  };

  return (
    <button
      type="button"
      onClick={openLogin}
      class="group flex w-full cursor-pointer items-center gap-3 border-b border-border/40 px-3 py-2 text-left transition-colors select-none last:border-0 hover:bg-overlay/40"
    >
      <span class="hidden w-3 shrink-0 md:inline-flex" />

      <span class="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-overlay text-accent transition-colors group-hover:border-accent/50">
        <FaIcon icon={faSpotify} class="size-4" />
      </span>

      <div class="flex min-w-0 flex-1 flex-col">
        <p class="truncate text-sm font-medium text-text group-hover:text-accent">
          Log me in anyways
        </p>
        <p class="truncate text-xs text-faint">Holt (Whitelist Only)</p>
      </div>

      <p class="hidden w-44 shrink-0 truncate text-xs text-muted lg:block xl:w-52">
        The hidden path
      </p>

      <div class="hidden w-52 shrink-0 items-center gap-1 overflow-hidden lg:flex xl:w-64">
        <span class="shrink-0 rounded-sm border border-border bg-overlay/70 px-1.5 py-0.5 font-mono text-xs whitespace-nowrap text-muted">
          /login
        </span>
      </div>

      <div class="flex w-12 shrink-0 items-center justify-end">
        <span class="font-mono text-xs text-faint tabular-nums">0:05</span>
      </div>

      <div class="flex w-17 shrink-0 items-center justify-end">
        <span
          title="Go to Spotify login"
          class="flex size-8 shrink-0 items-center justify-center rounded-md border border-transparent text-faint transition-colors group-hover:border-border group-hover:bg-overlay group-hover:text-accent"
        >
          <FaIcon icon={faArrowRightToBracket} class="size-3.5" />
        </span>
      </div>
    </button>
  );
};

export const SongsPane = () => (
  <div class="flex min-h-0 min-w-0 flex-1 flex-col md:gap-2">
    <div class="flex h-8 shrink-0 items-center gap-1.5 px-3 sm:gap-2.5 md:px-1">
      <h2 class="font-mono text-xs font-bold tracking-wider whitespace-nowrap text-text uppercase">
        Liked Songs
      </h2>
      <span class="font-mono text-xs text-faint">{getLikes().length}</span>

      <div class="ml-auto flex items-center gap-0.5 sm:gap-1">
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
              class="rounded-md px-2 py-1 font-sans text-xs whitespace-nowrap transition-colors sm:px-2.5"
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
          <span class="hidden w-3 shrink-0 md:inline-flex" />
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
              when={visibleLikes().length > 0 || showLoginEasterEgg()}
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
              <Show when={showLoginEasterEgg()}>
                <LoginEasterEggRow />
              </Show>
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
            <>
              <span class="truncate md:hidden">
                Tap + to add to a playlist · Tap cover to preview
              </span>
              <span class="hidden truncate md:inline">
                Shift+Click to multi-select · Drag onto a playlist
              </span>
            </>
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
