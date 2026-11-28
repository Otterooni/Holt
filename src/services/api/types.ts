import type { SandboxTrack } from "../../data/sandboxSnapshot";

export interface Profile {
  id: string;
  display_name: string;
  email?: string;
  images?: { url: string }[];
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  owner?: { id?: string };
  images?: { url: string }[];
  tracks?: { total?: number };
  items?: { total?: number };
  collaborative?: boolean;
}

export interface LikedTrack {
  added_at: string;
  track: SandboxTrack;
}

/** Partial shape of `playlist items` rows: the `fields` filter may omit anything, and unavailable tracks come back null. */
export interface PlaylistItemTrack {
  id?: string;
  uri?: string;
  name?: string;
  duration_ms?: number;
  artists?: { name?: string }[];
  album?: { name?: string; images?: { url?: string }[] };
}

export interface PlaylistItemsPage {
  items?: { item?: PlaylistItemTrack | null }[];
  next?: string | null;
}

export interface PendingChange {
  id: number;
  kind:
    | "add"
    | "create"
    | "remove"
    | "delete"
    | "rename"
    | "removeFromPlaylist";
  label: string;
  title: string;
  detail: string;
  artwork?: string;
  artworkKind: "album" | "playlist";
  artworkSeed: string;
  playlistId?: string;
  trackUri?: string;
  undo: () => void;
  /** Local state applied once this change's write lands; omit when queue-time state is final. */
  commit?: () => void;
  /** Network write for a kind that is not batched (create, rename). */
  write?: () => Promise<void>;
}
