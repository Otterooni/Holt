import { createSignal } from "solid-js";

export type MobilePane = "songs" | "playlists";
export type TrackFilter = "all" | "unsorted" | "queued";

export const [activeFilter, setActiveFilter] = createSignal<TrackFilter>("all");
export const [mobilePane, setMobilePane] = createSignal<MobilePane>("songs");
export const [sandboxEpoch, setSandboxEpoch] = createSignal(0);

export const bumpSandboxEpoch = () => setSandboxEpoch((n) => n + 1);

let searchInput: HTMLInputElement | undefined;

export const registerSearchInput = (element: HTMLInputElement) => {
  searchInput = element;
};

export const focusSearch = () => {
  searchInput?.focus();
  searchInput?.select();
};
