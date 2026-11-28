import { For, Show } from "solid-js";
import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { Artwork } from "./Artwork";
import { FaIcon } from "./FaIcon";
import { getLikes, getPlaylists } from "../services/api";
import { addTracksToPlaylist } from "../services/actions";
import { membershipOf } from "../services/derived";
import { assignMenu, setAssignMenu } from "../services/session";

const MENU_WIDTH = 224;
const MENU_HEIGHT = 288;

const menuStyle = () => {
  const menu = assignMenu();
  if (!menu) return {};

  const left = Math.max(
    8,
    Math.min(menu.x - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8),
  );
  const top =
    menu.y + MENU_HEIGHT > window.innerHeight
      ? menu.y - MENU_HEIGHT - 12
      : menu.y;

  return {
    left: `${left}px`,
    top: `${Math.max(8, top)}px`,
    width: `${MENU_WIDTH}px`,
  };
};

export const AssignMenu = () => (
  <Show when={assignMenu()}>
    {(menu) => (
      <>
        <div class="fixed inset-0 z-40" onClick={() => setAssignMenu(null)} />
        <div
          class="fixed z-50 flex max-h-72 animate-pop-in flex-col overflow-hidden rounded-lg border border-border bg-surface edge-highlight"
          style={menuStyle()}
        >
          <div class="border-b border-border px-3 py-2">
            <p class="font-mono text-xs tracking-wider text-faint uppercase">
              Add to playlist
            </p>
            <p class="truncate text-xs font-medium text-text">
              {getLikes().find((like) => like.track.uri === menu().uri)?.track
                .name ?? ""}
            </p>
          </div>
          <div class="min-h-0 flex-1 overflow-y-auto p-1">
            <For each={getPlaylists()}>
              {(playlist) => {
                const included = () =>
                  membershipOf(menu().uri).includes(playlist.name);

                return (
                  <button
                    type="button"
                    disabled={included()}
                    onClick={async () => {
                      const like = getLikes().find(
                        (candidate) => candidate.track.uri === menu().uri,
                      );
                      setAssignMenu(null);
                      if (like) await addTracksToPlaylist(playlist, [like]);
                    }}
                    class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors"
                    classList={{
                      "cursor-not-allowed opacity-45": included(),
                      "hover:bg-overlay": !included(),
                    }}
                  >
                    <Artwork
                      src={playlist.images?.[0]?.url}
                      alt={playlist.name}
                      kind="playlist"
                      seed={playlist.name}
                      class="size-6 rounded-sm"
                    />
                    <span class="min-w-0 flex-1 truncate text-xs text-text">
                      {playlist.name}
                    </span>
                    <Show when={included()}>
                      <FaIcon
                        icon={faCheck}
                        class="size-2.5 shrink-0 text-accent"
                      />
                    </Show>
                  </button>
                );
              }}
            </For>
          </div>
        </div>
      </>
    )}
  </Show>
);

export default AssignMenu;
