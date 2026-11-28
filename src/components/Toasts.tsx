import { For, Show } from "solid-js";
import { dismissToast, toasts } from "../services/toasts";

export const Toasts = () => (
  <div class="pointer-events-none fixed inset-x-3 bottom-14 z-30 flex flex-col gap-1.5 sm:left-auto sm:w-80">
    <For each={toasts()}>
      {(toast) => (
        <div
          class="pointer-events-auto flex animate-slide-in items-center gap-2.5 rounded-lg border bg-surface px-3 py-2.5 shadow-lg shadow-sunken/60"
          classList={{
            "border-accent/35": toast.type === "success",
            "border-danger/40": toast.type === "error",
            "border-border": toast.type === "info",
          }}
        >
          <span
            class="size-1.5 shrink-0 rounded-full"
            classList={{
              "bg-accent": toast.type === "success",
              "bg-danger": toast.type === "error",
              "bg-muted": toast.type === "info",
            }}
          />
          <p class="min-w-0 flex-1 text-xs/snug text-text">{toast.message}</p>
          <Show when={toast.undo}>
            {(undo) => (
              <button
                type="button"
                onClick={() => {
                  undo()();
                  dismissToast(toast.id);
                }}
                class="shrink-0 rounded-md border border-border px-2 py-0.5 font-sans text-xs font-medium whitespace-nowrap text-muted transition-colors hover:bg-overlay hover:text-text"
              >
                Undo
              </button>
            )}
          </Show>
        </div>
      )}
    </For>
  </div>
);

export default Toasts;
