import { useEffect, useMemo, useState, type DragEvent } from "react";
import { AlbumCard } from "../components/AlbumCard";
import { ImportPanel } from "../components/ImportPanel";
import { fetchAlbums, type AlbumSummary } from "../lib/api";
import { ALBUM_DRAG_MIME, parseAlbumDragPayload } from "../lib/dnd";

function moveAlbumToGroup(albums: AlbumSummary[], albumId: string, targetGroupDate: string) {
  const current = albums.find((album) => album.id === albumId);
  if (!current || current.groupDate === targetGroupDate) {
    return albums;
  }

  return albums.map((album) =>
    album.id === albumId ? { ...album, groupDate: targetGroupDate } : album
  );
}

export function HomePage({ initialAlbums }: { initialAlbums?: AlbumSummary[] }) {
  const [albums, setAlbums] = useState<AlbumSummary[]>(initialAlbums ?? []);

  useEffect(() => {
    if (initialAlbums) {
      return;
    }

    let active = true;
    void fetchAlbums().then((loaded) => {
      if (active) {
        setAlbums(loaded);
      }
    });

    return () => {
      active = false;
    };
  }, [initialAlbums]);

  const groupedAlbums = useMemo(() => {
    const grouped = new Map<string, AlbumSummary[]>();
    for (const album of albums) {
      const group = grouped.get(album.groupDate);
      if (group) {
        group.push(album);
      } else {
        grouped.set(album.groupDate, [album]);
      }
    }

    return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [albums]);

  function handleDropOnGroup(event: DragEvent<HTMLElement>, targetGroupDate: string) {
    event.preventDefault();
    const payload = parseAlbumDragPayload(event.dataTransfer.getData(ALBUM_DRAG_MIME));
    if (!payload) {
      return;
    }

    setAlbums((prev) => moveAlbumToGroup(prev, payload.albumId, targetGroupDate));
  }

  function handleDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
  }

  return (
    <main>
      <h1>Photo Organizer</h1>
      <ImportPanel />
      {groupedAlbums.map(([groupDate, group]) => (
        <section
          key={groupDate}
          aria-label={`group ${groupDate}`}
          onDrop={(event) => handleDropOnGroup(event, groupDate)}
          onDragOver={handleDragOver}
        >
          <h2>{groupDate}</h2>
          {group.map((album) => (
            <AlbumCard
              key={album.id}
              id={album.id}
              title={album.title}
              groupDate={album.groupDate}
            />
          ))}
        </section>
      ))}
    </main>
  );
}
