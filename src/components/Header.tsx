import { Show, createSignal, onCleanup, onMount } from "solid-js";
import {
  faArrowRightFromBracket,
  faMagnifyingGlass,
  faMusic,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import Button from "./Button";
import { FaIcon } from "./FaIcon";
import { authState, isSandbox, logoutClick } from "../services/auth";
import { resetSandbox } from "../services/api";
import { searchQuery, setSearchQuery } from "../services/search";
import { registerSearchInput } from "../services/ui";

export const Header = () => {
  const [focused, setFocused] = createSignal(false);
  const [aboutOpen, setAboutOpen] = createSignal(false);
  const hintVisible = () => !focused() && searchQuery() === "";

  onMount(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && aboutOpen()) setAboutOpen(false);
    };
    document.addEventListener("keydown", onKey);
    onCleanup(() => document.removeEventListener("keydown", onKey));
  });

  return (
    <Show when={authState.isLoggedIn()}>
      <header class="shrink-0 border-b border-border bg-surface">
        <div class="mx-auto flex w-full max-w-workbench flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 md:grid md:h-16 md:grid-cols-3 md:gap-4 md:py-0">
          <div class="flex min-w-0 items-center gap-3 md:justify-self-start">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-ink">
              <FaIcon icon={faMusic} class="size-4" />
            </span>
            <div class="flex min-w-0 flex-col">
              <span class="font-mono text-base/tight font-bold tracking-tight whitespace-nowrap text-text">
                Holt
                <Show when={isSandbox()}>
                  <span class="ml-1.5 text-xs font-normal text-faint">
                    (demo)
                  </span>
                </Show>
              </span>
              <span class="hidden truncate font-mono text-xs/normal text-faint sm:block">
                Organize your liked songs, you gremlin
              </span>
            </div>
          </div>

          <div class="order-3 flex h-10 w-full min-w-0 basis-full items-center gap-2.5 rounded-lg border border-border bg-sunken px-3 transition-colors focus-within:border-accent md:order-0 md:max-w-lg md:basis-auto md:justify-self-center">
            <FaIcon
              icon={faMagnifyingGlass}
              class="size-3.5 shrink-0 text-faint"
            />
            <input
              ref={(element) => registerSearchInput(element)}
              type="search"
              aria-label="Search liked songs"
              placeholder="Search liked songs..."
              value={searchQuery()}
              onInput={(event) => setSearchQuery(event.currentTarget.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              class="min-w-0 flex-1 bg-transparent font-mono text-xs text-text placeholder:text-faint focus:outline-none"
            />
            <Show when={hintVisible()}>
              <kbd class="hidden shrink-0 rounded-sm border border-border bg-overlay px-1.5 py-0.5 font-mono text-xs/none text-faint sm:inline-block">
                /
              </kbd>
            </Show>
          </div>

          <div class="ml-auto flex min-w-0 items-center justify-end gap-2 md:ml-0 md:justify-self-end">
            <Show when={isSandbox()}>
              <Button
                text="Why demo?"
                tone="quiet"
                size="sm"
                onClick={() => setAboutOpen(true)}
              />
              <Button
                text="Reset"
                tone="ghost"
                size="sm"
                title="Restore the demo library"
                onClick={resetSandbox}
              />
            </Show>

            <Show when={!isSandbox()}>
              <Button
                tone="quiet"
                size="sm"
                class="shrink-0"
                title="Logout"
                onClick={logoutClick}
              >
                <FaIcon icon={faArrowRightFromBracket} class="size-3.5" />
              </Button>
            </Show>
          </div>
        </div>
      </header>

      <Show when={aboutOpen()}>
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-sunken/70 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) setAboutOpen(false);
          }}
        >
          <div class="w-full max-w-md animate-pop-in rounded-xl border border-border bg-surface p-5">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="font-mono text-xs tracking-widest text-faint uppercase">
                  About Holt
                </p>
                <h2 class="mt-1 text-base font-semibold text-text">
                  Why this is permanently in demo mode
                </h2>
              </div>
              <Button
                tone="quiet"
                size="sm"
                title="Close"
                onClick={() => setAboutOpen(false)}
              >
                <FaIcon icon={faXmark} class="size-3.5" />
              </Button>
            </div>

            <div class="mt-3 flex flex-col gap-3 text-sm/relaxed text-muted">
              <p>
                Spotify locked public Web API access (Extended Quota Mode)
                behind a registered business entity and 250,000+ monthly active
                users, while capping indie apps in Development Mode at 5
                manually whitelisted accounts. Truly insane and completely
                unnecessary, basically killing indie devs because god forbid
                someone builds a weekend project without forming an LLC first.
              </p>
              <p>
                In the off chance you actually want to use this on your own
                library, I have to manually add your email to a 5-person guest
                list like it's a club. If you're a friend with a messy account,
                hit me up and I'll throw you in (unless all 5 slots are already
                claimed, then you're out of luck and have to fight someone for
                theirs). Probably not worth the hassle, but who am I to tell you
                how to live your life 🦦
              </p>
              <p>
                Either way, you can still mess around with a snapshot of real
                data right here. Nothing touches any real account, so go wild
                with it and trash my playlists.
              </p>
            </div>

            <div class="mt-5 flex justify-end">
              <Button
                text="That's wild dawg"
                tone="primary"
                size="md"
                onClick={() => setAboutOpen(false)}
              />
            </div>
          </div>
        </div>
      </Show>
    </Show>
  );
};

export default Header;
