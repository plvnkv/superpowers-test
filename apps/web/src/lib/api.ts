export type AlbumSummary = {
  id: string;
  title: string;
  groupDate: string;
};

export async function fetchAlbums(): Promise<AlbumSummary[]> {
  return [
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
}

export async function persistAlbumReorder(input: {
  albumId: string;
  toGroupDate: string;
}): Promise<void> {
  void input;
}
