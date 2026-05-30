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
    }
  ];
}
