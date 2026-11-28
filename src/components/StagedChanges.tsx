import { For, Show } from "solid-js";
import { Artwork } from "./Artwork";
import { Button } from "./Button";
import { undoChange } from "../services/api";
import type { PendingChange } from "../services/api";
import { filteredPendingChanges } from "../services/derived";
import { searchQuery } from "../services/search";

const DIFF_TAGS: Record<
  PendingChange["kind"],
  { text: string; class: string }
> = {
  add: { text: "+ ADD", class: "text-accent" },
  create: { text: "+ CREATE", class: "text-accent" },
  rename: { text: "~ RENAME", class: "text-accent" },
  remove: { text: "- UNLIKE", class: "text-danger" },
  delete: { text: "- DELETE", class: "text-danger" },
  removeFromPlaylist: { text: "- REMOVE", class: "text-danger" },
};

const DESTRUCTIVE_KINDS = new Set<PendingChange["kind"]>([
  "remove",
  "delete",
  "removeFromPlaylist",
]);

export const StagedChanges = () => (
  <>
    <div class="hidden h-9 shrink-0 items-center justify-between gap-3 border-b border-border bg-overlay/35 px-3 font-mono text-xs tracking-wider text-faint uppercase lg:flex">
      <span>Staged changes</span>
      <span>Nothing sent until you apply</span>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto bg-sunken/50">
      <Show
        when={filteredPendingChanges().length > 0}
        fallback={
          <div class="flex h-full flex-col items-center justify-center gap-1.5 p-6 text-center">
            <p class="text-sm text-muted">
              {searchQuery()
                ? `No queued changes matching "${searchQuery()}"`
                : "No changes queued yet"}
            </p>
            <Show when={!searchQuery()}>
              <p class="font-mono text-xs text-faint">
                Drag tracks, rename playlists, or unlike songs — nothing is
                written until you apply
              </p>
            </Show>
          </div>
        }
      >
        <For each={filteredPendingChanges()}>
          {(change) => (
            <div class="flex items-center gap-2.5 border-b border-border/40 px-3 py-2 transition-colors last:border-0 hover:bg-overlay/40 sm:gap-3">
              <Artwork
                src={change.artwork}
                alt={change.title}
                kind={change.artworkKind}
                seed={change.artworkSeed}
                class="size-10 rounded-md"
              />
              <div class="flex min-w-0 flex-1 flex-col">
                <p
                  class="truncate text-sm font-medium"
                  classList={{
                    "text-faint line-through": DESTRUCTIVE_KINDS.has(
                      change.kind,
                    ),
                    "text-text": !DESTRUCTIVE_KINDS.has(change.kind),
                  }}
                >
                  {change.title}
                </p>
                <p class="truncate text-xs text-faint">{change.detail}</p>
              </div>
              <span
                class={`shrink-0 font-mono text-xs font-bold whitespace-nowrap ${DIFF_TAGS[change.kind].class}`}
              >
                {DIFF_TAGS[change.kind].text}
              </span>
              <Button
                text="Undo"
                tone="ghost"
                size="sm"
                onClick={() => undoChange(change.id)}
              />
            </div>
          )}
        </For>
      </Show>
    </div>
  </>
);

export default StagedChanges;
