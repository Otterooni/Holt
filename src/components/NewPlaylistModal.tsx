import { Show, createSignal, onCleanup, onMount } from "solid-js";
import Button from "./Button";

export const NewPlaylistModal = (props: {
  track?: { name: string } | null;
  count?: number;
  onCancel: () => void;
  onCreate: (values: {
    name: string;
    description: string;
    isPublic: boolean;
  }) => Promise<void>;
}) => {
  const [name, setName] = createSignal("");
  const [description, setDescription] = createSignal("");
  const [isPublic, setIsPublic] = createSignal(true);
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);

  let input!: HTMLInputElement;

  onMount(() => {
    input.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") props.onCancel();
    };
    document.addEventListener("keydown", onKey);
    onCleanup(() => document.removeEventListener("keydown", onKey));
  });

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!name().trim() || busy()) return;

    setBusy(true);
    setError(null);

    try {
      await props.onCreate({
        name: name().trim(),
        description: description().trim(),
        isPublic: isPublic(),
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create the playlist",
      );
      setBusy(false);
    }
  };

  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-sunken/70 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) props.onCancel();
      }}
    >
      <form
        onSubmit={submit}
        class="w-full max-w-md animate-pop-in rounded-xl border border-border bg-surface p-5"
      >
        <p class="font-mono text-xs tracking-widest text-faint uppercase">
          New playlist
        </p>
        <h2 class="mt-1 text-base font-semibold text-text">
          Name your playlist
        </h2>
        <p class="mt-1 text-sm text-faint">
          <Show
            when={(props.count ?? 0) > 1}
            fallback={
              <Show
                when={props.track}
                fallback="Creates an empty playlist you can fill later."
              >
                {(track) => `Starts with "${track().name}".`}
              </Show>
            }
          >
            {`Starts with ${props.count} tracks.`}
          </Show>
        </p>

        <div class="mt-4 flex flex-col gap-3">
          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-medium text-muted">Name</span>
            <input
              ref={input}
              type="text"
              required
              maxLength={100}
              value={name()}
              onInput={(event) => setName(event.currentTarget.value)}
              placeholder="Late night drive"
              class="rounded-lg border border-border bg-sunken px-2.5 py-2 text-sm text-text placeholder:text-faint focus:border-accent focus:outline-none"
            />
          </label>

          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-medium text-muted">Description</span>
            <textarea
              rows={2}
              maxLength={300}
              value={description()}
              onInput={(event) => setDescription(event.currentTarget.value)}
              placeholder="Optional"
              class="resize-none rounded-lg border border-border bg-sunken px-2.5 py-2 text-sm text-text placeholder:text-faint focus:border-accent focus:outline-none"
            />
          </label>

          <label class="flex cursor-pointer items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={isPublic()}
              onChange={(event) => setIsPublic(event.currentTarget.checked)}
              class="size-4 accent-accent"
            />
            Public playlist
          </label>
        </div>

        <Show when={error()}>
          <p class="mt-3 text-xs text-danger">{error()}</p>
        </Show>

        <div class="mt-5 flex justify-end gap-2">
          <Button
            text="Cancel"
            tone="quiet"
            size="md"
            onClick={props.onCancel}
          />
          <Button
            text={busy() ? "Creating…" : "Create playlist"}
            tone="primary"
            size="md"
            type="submit"
            disabled={busy() || !name().trim()}
          />
        </div>
      </form>
    </div>
  );
};

export default NewPlaylistModal;
