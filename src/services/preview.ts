export interface PreviewTrack {
  id: string;
  name: string;
  artist: string;
  artwork?: string;
}

export interface PreviewHandlers {
  onDuration(seconds: number): void;
  onTime(seconds: number): void;
  onPlay(): void;
  onPause(): void;
  onEnded(): void;
}

export interface PreviewAudio {
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  setVolume(linear: number): void;
  dispose(): void;
}

const VOLUME_KEY = "holt_preview_volume";
export const DEFAULT_PREVIEW_VOLUME = 0.075;

const previewCache = new Map<string, string | null>();

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export const resolvePreviewUrl = async (
  track: PreviewTrack,
): Promise<string | null> => {
  if (previewCache.has(track.id)) return previewCache.get(track.id) ?? null;

  const query = `${track.artist} ${track.name}`.trim();
  const url = `https://itunes.apple.com/search?media=music&entity=song&limit=25&term=${encodeURIComponent(query)}`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;

    const data: {
      results?: {
        trackName?: string;
        artistName?: string;
        previewUrl?: string;
      }[];
    } = await res.json();

    const candidates = (data.results ?? []).filter((item) => item.previewUrl);
    if (candidates.length === 0) {
      previewCache.set(track.id, null);
      return null;
    }

    const wantedTrack = normalize(track.name);
    const wantedArtists = track.artist
      .split(",")
      .map(normalize)
      .filter(Boolean);

    const artistMatches = (candidateArtist: string) => {
      if (wantedArtists.length === 0) return true;
      const normArtist = normalize(candidateArtist);
      if (!normArtist) return false;
      return wantedArtists.some(
        (artist) => normArtist.includes(artist) || artist.includes(normArtist),
      );
    };

    const artistCandidates = candidates.filter((item) =>
      artistMatches(item.artistName ?? ""),
    );

    const best =
      (wantedTrack &&
        artistCandidates.find(
          (item) => normalize(item.trackName ?? "") === wantedTrack,
        )) ||
      (wantedTrack &&
        artistCandidates.find((item) => {
          const normTitle = normalize(item.trackName ?? "");
          return (
            normTitle.length > 0 &&
            (normTitle.includes(wantedTrack) || wantedTrack.includes(normTitle))
          );
        })) ||
      null;

    const found = best?.previewUrl ?? null;
    previewCache.set(track.id, found);
    return found;
  } catch {
    return null;
  }
};

export const formatSeconds = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
};

export const readStoredVolume = () => {
  const raw = localStorage.getItem(VOLUME_KEY);
  const parsed = raw !== null ? Number(raw) : NaN;
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 1
    ? parsed
    : DEFAULT_PREVIEW_VOLUME;
};

export const persistVolume = (value: number) => {
  localStorage.setItem(VOLUME_KEY, String(value));
};

export const createPreviewAudio = (
  url: string,
  handlers: PreviewHandlers,
): PreviewAudio => {
  const element = new Audio(url);
  let volume = 0;

  // Perceptual curve: linear 0.1 sounds ~45% loud on mastered tracks; squaring makes 10% genuinely quiet.
  const apply = () => {
    element.volume = Math.min(Math.max(volume * volume, 0), 1);
  };
  apply();

  element.addEventListener("loadedmetadata", () => {
    apply();
    if (Number.isFinite(element.duration))
      handlers.onDuration(element.duration);
  });
  element.addEventListener("timeupdate", () =>
    handlers.onTime(element.currentTime),
  );
  element.addEventListener("play", () => {
    apply();
    handlers.onPlay();
  });
  element.addEventListener("pause", () => handlers.onPause());
  element.addEventListener("ended", () => handlers.onEnded());

  return {
    play: () => {
      void element.play().catch(() => handlers.onPause());
    },
    pause: () => element.pause(),
    seek: (seconds) => {
      element.currentTime = seconds;
    },
    setVolume: (linear) => {
      volume = linear;
      apply();
    },
    dispose: () => {
      element.pause();
      element.src = "";
    },
  };
};
