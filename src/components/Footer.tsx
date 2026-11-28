import { Show, createSignal, onCleanup } from "solid-js";
import { faGithub } from "@fortawesome/free-brands-svg-icons";
import Button from "./Button";
import { FaIcon } from "./FaIcon";
import { activeFilter, setActiveFilter, setMobilePane } from "../services/ui";
import { applyChanges, discardChanges, pendingChanges } from "../services/api";

export const Footer = () => {
  const [applying, setApplying] = createSignal(false);
  const [status, setStatus] = createSignal<string | null>(null);
  let statusTimer: number | undefined;

  const flash = (message: string) => {
    window.clearTimeout(statusTimer);
    setStatus(message);
    statusTimer = window.setTimeout(() => setStatus(null), 3000);
  };

  const applyAll = async () => {
    setApplying(true);
    setStatus(null);

    try {
      const count = await applyChanges();
      if (activeFilter() === "queued") setActiveFilter("all");
      flash(`Applied ${count} change${count === 1 ? "" : "s"}`);
    } catch (error) {
      flash(error instanceof Error ? error.message : "Apply failed");
    } finally {
      setApplying(false);
    }
  };

  const discardAll = () => {
    discardChanges();
    if (activeFilter() === "queued") setActiveFilter("all");
    flash("Discarded");
  };

  onCleanup(() => {
    window.clearTimeout(statusTimer);
  });

  return (
    <footer class="shrink-0 border-t border-border bg-surface font-mono text-xs text-faint">
      <div class="mx-auto flex h-12 w-full max-w-workbench items-center justify-between gap-2 px-4">
        <div class="flex min-w-0 items-center gap-3">
          <a
            href="https://github.com/Otterooni/Holt"
            target="_blank"
            rel="noreferrer"
            title="Source on GitHub"
            class="flex shrink-0 items-center gap-1.5 transition-colors hover:text-text"
          >
            <FaIcon icon={faGithub} class="size-3.5" />
            <span class="hidden sm:inline">Source</span>
          </a>
          <span class="hidden truncate whitespace-nowrap md:inline">
            / search · Ctrl+Z undo · Esc close
          </span>
        </div>

        <Show
          when={pendingChanges().length > 0}
          fallback={
            <span class="truncate whitespace-nowrap">
              {status() ?? "Nothing pending"}
            </span>
          }
        >
          <div class="flex items-center gap-2 text-text">
            <button
              type="button"
              onClick={() => {
                setMobilePane("songs");
                setActiveFilter(activeFilter() === "queued" ? "all" : "queued");
              }}
              class="rounded-lg px-2 py-1 font-sans text-xs font-medium whitespace-nowrap text-accent transition-colors hover:bg-overlay"
            >
              {pendingChanges().length} pending
            </button>
            <Button
              text="Discard"
              tone="quiet"
              size="sm"
              onClick={discardAll}
            />
            <Button
              tone="primary"
              size="sm"
              disabled={applying()}
              onClick={applyAll}
            >
              <Show
                when={applying()}
                fallback={
                  <>
                    <span class="sm:hidden">Apply</span>
                    <span class="hidden sm:inline">Apply changes</span>
                  </>
                }
              >
                Applying…
              </Show>
            </Button>
          </div>
        </Show>
      </div>
    </footer>
  );
};

export default Footer;
