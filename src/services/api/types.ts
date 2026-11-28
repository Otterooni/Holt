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

export interface PlaylistItemsPage {
  items?: { item?: { uri?: string } }[];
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
  run: () => Promise<void>;
}
