import type {
  AlbumRecord,
  AlbumReorderUpdate,
  AlbumRepository
} from "../albums/albumRepository";

type ReorderAlbumInput = {
  albumRepository: Pick<AlbumRepository, "list" | "applyReorderUpdates">;
  albumId: string;
  toGroupDate: string;
  toIndex: number;
  expectedVersion: number;
  now?: string;
};

function bySortOrderAndId(a: AlbumRecord, b: AlbumRecord): number {
  if (a.sortOrder !== b.sortOrder) {
    return a.sortOrder - b.sortOrder;
  }

  return a.id.localeCompare(b.id);
}

export function reorderAlbum(input: ReorderAlbumInput): AlbumRecord[] {
  const now = input.now ?? new Date().toISOString();
  const albums = input.albumRepository.list();
  const albumById = new Map(albums.map((album) => [album.id, album]));
  const movingAlbum = albumById.get(input.albumId);

  if (!movingAlbum) {
    throw new Error("album not found");
  }

  if (movingAlbum.version !== input.expectedVersion) {
    throw new Error("conflict: stale version");
  }

  const sourceGroupDate = movingAlbum.groupDate;
  const withoutMovingAlbum = albums.filter((album) => album.id !== input.albumId);

  const sourceGroup = withoutMovingAlbum
    .filter((album) => album.groupDate === sourceGroupDate)
    .sort(bySortOrderAndId);
  const targetGroup = withoutMovingAlbum
    .filter((album) => album.groupDate === input.toGroupDate)
    .sort(bySortOrderAndId);

  const insertionIndex = Math.max(0, Math.min(input.toIndex, targetGroup.length));
  targetGroup.splice(insertionIndex, 0, { ...movingAlbum, groupDate: input.toGroupDate });

  const nextById = new Map<string, AlbumRecord>();
  for (const [index, album] of sourceGroup.entries()) {
    nextById.set(album.id, { ...album, sortOrder: index });
  }
  for (const [index, album] of targetGroup.entries()) {
    nextById.set(album.id, { ...album, sortOrder: index });
  }

  const updates: AlbumReorderUpdate[] = [];
  for (const [id, nextAlbum] of nextById.entries()) {
    const currentAlbum = albumById.get(id);
    if (!currentAlbum) {
      continue;
    }

    if (
      currentAlbum.groupDate !== nextAlbum.groupDate ||
      currentAlbum.sortOrder !== nextAlbum.sortOrder
    ) {
      updates.push({
        id,
        groupDate: nextAlbum.groupDate,
        sortOrder: nextAlbum.sortOrder,
        expectedVersion: currentAlbum.version
      });
    }
  }

  input.albumRepository.applyReorderUpdates(updates, now);
  return input.albumRepository.list();
}
