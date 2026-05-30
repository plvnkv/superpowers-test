import { useEffect, useRef, useState } from "react";
import { PhotoTileGrid } from "../components/PhotoTileGrid";
import { fetchAlbumPhotos, type AlbumPhoto } from "../lib/api";

const PAGE_SIZE = 12;

export function AlbumPage({ albumId }: { albumId: string }) {
  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeRequestIdRef = useRef(0);

  async function loadMore(nextOffset: number, replace = false, requestId = activeRequestIdRef.current) {
    setLoading(true);
    setError(null);

    try {
      const result = await fetchAlbumPhotos({
        albumId,
        offset: nextOffset,
        limit: PAGE_SIZE
      });

      if (requestId !== activeRequestIdRef.current) {
        return;
      }

      setPhotos((prev) => (replace ? result.photos : [...prev, ...result.photos]));
      setOffset(nextOffset + result.photos.length);
      setHasMore(result.hasMore);
    } catch {
      if (requestId !== activeRequestIdRef.current) {
        return;
      }

      setError("Unable to load photos. Please try again.");
    } finally {
      if (requestId === activeRequestIdRef.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    activeRequestIdRef.current += 1;
    const requestId = activeRequestIdRef.current;

    setPhotos([]);
    setOffset(0);
    setHasMore(true);
    setError(null);
    void loadMore(0, true, requestId);
  }, [albumId]);

  return (
    <main>
      <h1>Album {albumId}</h1>
      <PhotoTileGrid photos={photos} />
      {error ? <p role="alert">{error}</p> : null}
      {hasMore && !loading ? (
        <button onClick={() => void loadMore(offset, false, activeRequestIdRef.current)}>
          Load more
        </button>
      ) : null}
    </main>
  );
}
