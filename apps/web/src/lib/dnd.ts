export const ALBUM_DRAG_MIME = "application/x-photo-organizer-album";

export type AlbumDragPayload = {
  albumId: string;
  groupDate: string;
};

export function serializeAlbumDragPayload(payload: AlbumDragPayload): string {
  return JSON.stringify(payload);
}

export function parseAlbumDragPayload(value: string): AlbumDragPayload {
  return JSON.parse(value) as AlbumDragPayload;
}
