import { useEffect, useMemo, useState, type DragEvent } from "react";
import { AlbumCard } from "../components/AlbumCard";
import { ImportPanel } from "../components/ImportPanel";
import {
  fetchAlbums,
  persistAlbumReorder,
  type AlbumSummary
} from "../lib/api";
import { ALBUM_DRAG_MIME, parseAlbumDragPayload } from "../lib/dnd";

function moveAlbumToGroup(albums: AlbumSummary[], albumId: string, targetGroupDate: string) {
  const currentIndex = albums.findIndex((album) => album.id === albumId);
  if (currentIndex < 0) {
    return albums;
  }

  const current = albums[currentIndex];
  const withoutCurrent = albums.filter((album) => album.id !== albumId);
  const updated = { ...current, groupDate: targetGroupDate };

  let insertionIndex = withoutCurrent.length;
  for (let i = withoutCurrent.length - 1; i >= 0; i -= 1) {
    if (withoutCurrent[i].groupDate === targetGroupDate) {
      insertionIndex = i + 1;
      break;
    }
  }

  return [
    ...withoutCurrent.slice(0, insertionIndex),
    updated,
    ...withoutCurrent.slice(insertionIndex)
  ];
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

    const previousAlbums = albums;
    setAlbums((prev) => moveAlbumToGroup(prev, payload.albumId, targetGroupDate));

    void persistAlbumReorder({
      albumId: payload.albumId,
      toGroupDate: targetGroupDate
    }).catch(() => {
      setAlbums(previousAlbums);
    });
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
