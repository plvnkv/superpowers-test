import { useEffect, useState } from "react";
import { PhotoTileGrid } from "../components/PhotoTileGrid";
import { fetchAlbumPhotos, type AlbumPhoto } from "../lib/api";

const PAGE_SIZE = 12;

export function AlbumPage({ albumId }: { albumId: string }) {
  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);

  async function loadMore(nextOffset: number, replace = false) {
    setLoading(true);
    const result = await fetchAlbumPhotos({
      albumId,
      offset: nextOffset,
      limit: PAGE_SIZE
    });

    setPhotos((prev) => (replace ? result.photos : [...prev, ...result.photos]));
    setOffset(nextOffset + result.photos.length);
    setHasMore(result.hasMore);
    setLoading(false);
  }

  useEffect(() => {
    setPhotos([]);
    setOffset(0);
    setHasMore(true);
    void loadMore(0, true);
  }, [albumId]);

  return (
    <main>
      <h1>Album {albumId}</h1>
      <PhotoTileGrid photos={photos} />
      {hasMore && !loading ? (
        <button onClick={() => void loadMore(offset)}>Load more</button>
      ) : null}
    </main>
  );
}
