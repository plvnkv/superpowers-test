export type AlbumSummary = {
  id: string;
  title: string;
  groupDate: string;
};

export type AlbumPhoto = {
  id: string;
  src: string;
};

const STORAGE_KEY = "photo-organizer.albums";

const defaultAlbums: AlbumSummary[] = [
  {
    id: "album-1",
    title: "New Year",
    groupDate: "2024-01-01"
  },
  {
    id: "album-2",
    title: "Ski Trip",
    groupDate: "2024-01-01"
  },
  {
    id: "album-3",
    title: "Spring Picnic",
    groupDate: "2024-02-01"
  }
];

function readStoredAlbums(): AlbumSummary[] | null {
  if (typeof localStorage === "undefined") {
    return null;
  }

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as AlbumSummary[];
    if (!Array.isArray(parsed)) {
      return null;
    }

    return parsed.filter(
      (item) =>
        typeof item?.id === "string" &&
        typeof item?.title === "string" &&
        typeof item?.groupDate === "string"
    );
  } catch {
    return null;
  }
}

function writeStoredAlbums(albums: AlbumSummary[]) {
  if (typeof localStorage === "undefined") {
    return;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(albums));
}

export async function fetchAlbums(): Promise<AlbumSummary[]> {
  const stored = readStoredAlbums();
  if (stored && stored.length > 0) {
    return stored;
  }

  writeStoredAlbums(defaultAlbums);
  return defaultAlbums;
}

export async function persistAlbumReorder(input: {
  albums: AlbumSummary[];
}): Promise<void> {
  writeStoredAlbums(input.albums);
}

export async function fetchAlbumPhotos(input: {
  albumId: string;
  offset?: number;
  limit?: number;
}): Promise<{ photos: AlbumPhoto[]; hasMore: boolean }> {
  const offset = input.offset ?? 0;
  const limit = input.limit ?? 12;
  const total = 24;

  const end = Math.min(offset + limit, total);
  const photos: AlbumPhoto[] = [];

  for (let index = offset; index < end; index += 1) {
    photos.push({
      id: `${input.albumId}-photo-${index + 1}`,
      src: `/placeholder-${index + 1}.jpg`
    });
  }

  return {
    photos,
    hasMore: end < total
  };
}
