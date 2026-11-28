import { Show } from "solid-js";
import { Artwork } from "./Artwork";
import { dragPoint, dragStack } from "../services/session";

const position = (point: { x: number; y: number }) => ({
  left: `${Math.min(Math.max(point.x - 112, 8), window.innerWidth - 232)}px`,
  top: `${Math.min(Math.max(point.y - 22, 8), window.innerHeight - 64)}px`,
});

export const DragGhost = () => (
  <Show when={dragStack().length > 0 ? dragPoint() : null}>
    {(point) => (
      <div
        class="pointer-events-none fixed z-50 flex w-56 items-center gap-2 rounded-lg border border-accent/40 bg-surface p-1.5 opacity-95 edge-highlight select-none"
        style={position(point())}
      >
        <Show when={dragStack()[0]}>
          {(like) => (
            <>
              <Artwork
                src={like().track.album.images?.[0]?.url}
                alt={like().track.name}
                kind="album"
                seed={like().track.name}
                class="size-8 rounded-md"
              />
              <div class="flex min-w-0 flex-1 flex-col">
                <p class="truncate text-xs font-medium text-text">
                  {like().track.name}
                </p>
                <p class="truncate font-mono text-xs text-faint">
                  {dragStack().length > 1
                    ? `${dragStack().length} tracks`
                    : like()
                        .track.artists.map((artist) => artist.name)
                        .join(", ")}
                </p>
              </div>
            </>
          )}
        </Show>
      </div>
    )}
  </Show>
);

export default DragGhost;
