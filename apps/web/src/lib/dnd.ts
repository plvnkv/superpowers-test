export const ALBUM_DRAG_MIME = "application/x-photo-organizer-album";

export type AlbumDragPayload = {
  albumId: string;
  groupDate: string;
};

export function serializeAlbumDragPayload(payload: AlbumDragPayload): string {
  return JSON.stringify(payload);
}

export function parseAlbumDragPayload(value: string): AlbumDragPayload | null {
  try {
    const parsed = JSON.parse(value) as Partial<AlbumDragPayload>;
    if (typeof parsed.albumId !== "string" || typeof parsed.groupDate !== "string") {
      return null;
    }

    return {
      albumId: parsed.albumId,
      groupDate: parsed.groupDate
    };
  } catch {
    return null;
  }
}
