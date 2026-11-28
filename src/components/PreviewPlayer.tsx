import { Show, createEffect, createSignal, onCleanup } from "solid-js";
import {
  faGripVertical,
  faPause,
  faPlay,
  faVolumeLow,
  faVolumeXmark,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import Artwork from "./Artwork";
import { FaIcon } from "./FaIcon";
import {
  createPreviewAudio,
  formatSeconds,
  persistVolume,
  readStoredVolume,
  resolvePreviewUrl,
} from "../services/preview";
import type { PreviewAudio, PreviewTrack } from "../services/preview";

export type { PreviewTrack };

export const PreviewPlayer = (props: {
  track: PreviewTrack;
  onClose: () => void;
}) => {
  const [status, setStatus] = createSignal<"loading" | "ready" | "missing">(
    "loading",
  );
  const [playing, setPlaying] = createSignal(false);
  const [currentTime, setCurrentTime] = createSignal(0);
  const [duration, setDuration] = createSignal(30);
  const [volume, setVolume] = createSignal(readStoredVolume());
  const [muted, setMuted] = createSignal(false);
  const [pos, setPos] = createSignal<{ x: number; y: number } | null>(null);

  let player: PreviewAudio | undefined;
  let cardEl: HTMLDivElement | undefined;
  let requestSeq = 0;

  const linearVolume = () => (muted() ? 0 : volume());

  const syncVolume = () => {
    player?.setVolume(linearVolume());
  };

  createEffect(() => {
    const track = props.track;
    const seq = ++requestSeq;

    player?.dispose();
    player = undefined;

    setPlaying(false);
    setCurrentTime(0);
    setDuration(30);
    setStatus("loading");

    void resolvePreviewUrl(track).then((url) => {
      if (seq !== requestSeq) return;
      if (!url) {
        setStatus("missing");
        return;
      }

      player = createPreviewAudio(url, {
        onDuration: (seconds) => {
          if (seq === requestSeq) setDuration(seconds);
        },
        onTime: (seconds) => {
          if (seq === requestSeq) setCurrentTime(seconds);
        },
        onPlay: () => {
          if (seq !== requestSeq) return;
          syncVolume();
          setPlaying(true);
        },
        onPause: () => {
          if (seq === requestSeq) setPlaying(false);
        },
        onEnded: () => {
          if (seq !== requestSeq) return;
          setPlaying(false);
          setCurrentTime(0);
        },
      });

      syncVolume();
      setStatus("ready");
      player.play();
    });
  });

  createEffect(() => {
    linearVolume();
    syncVolume();
  });

  onCleanup(() => {
    requestSeq += 1;
    player?.dispose();
    player = undefined;
  });

  const togglePlay = () => {
    if (!player || status() !== "ready") return;
    if (playing()) player.pause();
    else player.play();
  };

  const handleVolumeInput = (next: number) => {
    setVolume(next);
    if (next > 0 && muted()) setMuted(false);
    persistVolume(next);
  };

  const handleSeek = (event: MouseEvent) => {
    if (!player || status() !== "ready" || duration() <= 0) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const ratio = Math.min(
      Math.max((event.clientX - rect.left) / rect.width, 0),
      1,
    );
    const target = ratio * duration();
    player.seek(target);
    setCurrentTime(target);
  };

  const startDrag = (event: PointerEvent) => {
    if ((event.target as HTMLElement).closest("button")) return;
    if (!cardEl) return;

    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture(event.pointerId);

    const rect = cardEl.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;

    const onMove = (moveEvent: PointerEvent) => {
      const maxX = Math.max(8, window.innerWidth - rect.width - 8);
      const maxY = Math.max(8, window.innerHeight - rect.height - 8);
      setPos({
        x: Math.min(Math.max(moveEvent.clientX - offsetX, 8), maxX),
        y: Math.min(Math.max(moveEvent.clientY - offsetY, 8), maxY),
      });
    };

    const onUp = () => {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onUp);
      handle.removeEventListener("pointercancel", onUp);
    };

    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onUp);
    handle.addEventListener("pointercancel", onUp);
  };

  const progressPercent = () =>
    duration() > 0 ? Math.min((currentTime() / duration()) * 100, 100) : 0;

  return (
    <div
      ref={cardEl}
      style={
        pos() ? { left: `${pos()!.x}px`, top: `${pos()!.y}px` } : undefined
      }
      class="fixed z-40 animate-pop-in overflow-hidden rounded-xl border border-border bg-surface shadow-lg shadow-sunken/70 md:w-84"
      classList={{
        "inset-x-3 bottom-14 md:inset-x-auto md:bottom-15 md:left-4": !pos(),
        "w-80": Boolean(pos()),
      }}
    >
      <div
        onPointerDown={startDrag}
        class="flex h-8 cursor-grab touch-none items-center justify-between gap-2 border-b border-border bg-overlay/40 px-3 select-none active:cursor-grabbing"
      >
        <div class="flex items-center gap-1.5 text-faint">
          <FaIcon icon={faGripVertical} class="size-3" />
          <span class="font-mono text-xs tracking-wider uppercase">
            Preview
          </span>
        </div>
        <button
          type="button"
          onClick={props.onClose}
          aria-label="Close preview"
          title="Close preview"
          class="flex size-5 shrink-0 items-center justify-center rounded-sm text-faint transition-colors hover:bg-overlay hover:text-text"
        >
          <FaIcon icon={faXmark} class="size-3" />
        </button>
      </div>

      <div class="flex flex-col gap-2.5 p-3">
        <div class="flex items-center gap-2.5">
          <Artwork
            src={props.track.artwork}
            alt={props.track.name}
            kind="album"
            seed={props.track.name}
            class="size-10 rounded-md"
          />
          <div class="flex min-w-0 flex-1 flex-col">
            <p class="truncate text-sm font-medium text-text">
              {props.track.name}
            </p>
            <p class="truncate text-xs text-faint">{props.track.artist}</p>
          </div>
          <button
            type="button"
            disabled={status() !== "ready"}
            onClick={togglePlay}
            aria-label={playing() ? "Pause preview" : "Play preview"}
            class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-ink transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <FaIcon icon={playing() ? faPause : faPlay} class="size-3.5" />
          </button>
        </div>

        <Show
          when={status() !== "missing"}
          fallback={
            <p class="font-mono text-xs text-faint">
              No 30s preview available for this track
            </p>
          }
        >
          <div class="flex flex-col gap-1.5">
            <div
              onClick={handleSeek}
              class="h-1.5 cursor-pointer overflow-hidden rounded-full bg-sunken"
            >
              <div
                class="h-full rounded-full bg-accent transition-all duration-100"
                style={{ width: `${progressPercent()}%` }}
              />
            </div>

            <div class="flex items-center justify-between gap-3">
              <span class="font-mono text-xs text-faint tabular-nums">
                {status() === "loading"
                  ? "Loading…"
                  : `${formatSeconds(currentTime())} / ${formatSeconds(duration())}`}
              </span>

              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMuted(!muted())}
                  aria-label={muted() ? "Unmute" : "Mute"}
                  class="flex size-5 items-center justify-center rounded-sm text-faint transition-colors hover:text-text"
                >
                  <FaIcon
                    icon={
                      muted() || volume() === 0 ? faVolumeXmark : faVolumeLow
                    }
                    class="size-3"
                  />
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  aria-label="Preview volume"
                  value={linearVolume()}
                  onInput={(event) =>
                    handleVolumeInput(Number(event.currentTarget.value))
                  }
                  class="h-1 w-20 cursor-pointer accent-accent"
                />
                <span class="w-8 text-right font-mono text-xs text-faint tabular-nums">
                  {Math.round(linearVolume() * 100)}%
                </span>
              </div>
            </div>
          </div>
        </Show>
      </div>
    </div>
  );
};

export default PreviewPlayer;
