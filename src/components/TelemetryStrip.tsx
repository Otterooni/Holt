import { Show } from "solid-js";
import { Artwork } from "./Artwork";
import { getUserDisplayName, getUserProfileImage } from "../services/api";
import {
  libraryTracks,
  oldestYear,
  sortedCount,
  sortedPercent,
  topArtist,
  topPlaylist,
  totalRuntime,
  uniqueArtistCount,
} from "../services/derived";

const Divider = () => <span class="h-7 w-px bg-border" />;

export const TelemetryStrip = () => (
  <div class="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-border bg-surface/60 px-4 py-2.5 sm:gap-4 sm:py-3 md:rounded-xl md:border md:bg-surface md:px-4 md:py-3">
    <div class="flex min-w-0 items-center gap-3 sm:gap-3.5">
      <Show
        when={getUserProfileImage()}
        fallback={
          <Artwork
            alt={getUserDisplayName() || "Profile"}
            kind="album"
            seed={getUserDisplayName()}
            class="size-10 shrink-0 rounded-full border border-border sm:size-14"
          />
        }
      >
        {(src) => (
          <div class="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-overlay/60 sm:size-14">
            <img
              src={src()}
              alt={getUserDisplayName() || "Profile"}
              class="size-full scale-105 object-contain"
            />
          </div>
        )}
      </Show>
      <div class="flex min-w-0 flex-col gap-0.5">
        <h1 class="truncate font-mono text-base/tight font-bold text-text sm:text-lg/tight">
          {getUserDisplayName() || "Ru"}
        </h1>
        <p class="truncate font-mono text-xs text-faint">
          {oldestYear() ? `Sorting since ${oldestYear()}` : "Spotify library"}
        </p>
      </div>
    </div>

    <div class="hidden items-center gap-6 lg:flex">
      <div class="flex flex-col gap-0.5 font-mono">
        <span class="text-xs text-faint uppercase">Runtime</span>
        <span class="text-sm font-bold text-text tabular-nums">
          {totalRuntime()}
        </span>
      </div>
      <Divider />
      <div class="flex flex-col gap-0.5 font-mono">
        <span class="text-xs text-faint uppercase">Artists</span>
        <span class="text-sm font-bold text-text tabular-nums">
          {uniqueArtistCount()}
        </span>
      </div>
      <Divider />
      <div class="flex max-w-44 flex-col gap-0.5 font-mono">
        <div class="flex items-center justify-between gap-2 text-xs text-faint uppercase">
          <span>Top artist</span>
          <Show when={topArtist().count > 0}>
            <span class="tabular-nums">{topArtist().count}</span>
          </Show>
        </div>
        <span class="truncate text-sm font-bold text-text">
          {topArtist().name}
        </span>
      </div>
      <span class="hidden h-7 w-px bg-border xl:block" />
      <div class="hidden max-w-48 flex-col gap-0.5 font-mono xl:flex">
        <div class="flex items-center justify-between gap-2 text-xs text-faint uppercase">
          <span>Biggest playlist</span>
          <Show when={topPlaylist().count > 0}>
            <span class="tabular-nums">{topPlaylist().count}</span>
          </Show>
        </div>
        <span class="truncate text-sm font-bold text-text">
          {topPlaylist().name}
        </span>
      </div>
    </div>

    <div class="flex w-full flex-col gap-1.5 sm:w-64 md:w-72">
      <div class="flex items-center justify-between gap-2 font-mono text-xs">
        <span class="text-muted">
          <span class="font-bold text-text">{sortedCount()}</span> /{" "}
          {libraryTracks().length} sorted
        </span>
        <span class="font-bold text-accent">
          {Math.round(sortedPercent())}%
        </span>
      </div>
      <div class="h-1.5 overflow-hidden rounded-full bg-sunken">
        <div
          class="h-full rounded-full bg-accent transition-all duration-300 ease-out"
          style={{ width: `${sortedPercent()}%` }}
        />
      </div>
    </div>
  </div>
);

export default TelemetryStrip;
