import type { AlbumPhoto } from "../lib/api";

export function PhotoTileGrid({ photos }: { photos: AlbumPhoto[] }) {
  return (
    <section>
      {photos.map((photo) => (
        <img
          key={photo.id}
          src={photo.src}
          alt="photo tile"
          width={160}
          height={160}
          loading="lazy"
        />
      ))}
    </section>
  );
}
