import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent
} from "react";
import { AlbumCard } from "../components/AlbumCard";
import { ImportPanel } from "../components/ImportPanel";
import {
  fetchAlbums,
  persistAlbumReorder,
  type AlbumSummary
} from "../lib/api";
import { ALBUM_DRAG_MIME, parseAlbumDragPayload } from "../lib/dnd";

function moveAlbumToGroup(
  albums: AlbumSummary[],
  albumId: string,
  targetGroupDate: string,
  targetIndex?: number
) {
  const currentIndex = albums.findIndex((album) => album.id === albumId);
  if (currentIndex < 0) {
    return albums;
  }

  const current = albums[currentIndex];
  const sourceGroupAlbums = albums.filter(
    (album) => album.groupDate === current.groupDate
  );
  const sourceGroupIndex = sourceGroupAlbums.findIndex((album) => album.id === albumId);
  const withoutCurrent = albums.filter((album) => album.id !== albumId);
  const updated = { ...current, groupDate: targetGroupDate };

  let insertionIndex = withoutCurrent.length;
  for (let i = withoutCurrent.length - 1; i >= 0; i -= 1) {
    if (withoutCurrent[i].groupDate === targetGroupDate) {
      insertionIndex = i + 1;
      break;
    }
  }

  if (typeof targetIndex === "number") {
    const groupStart = withoutCurrent.findIndex((album) => album.groupDate === targetGroupDate);
    if (groupStart >= 0) {
      const groupLength = withoutCurrent.filter(
        (album) => album.groupDate === targetGroupDate
      ).length;
      const adjustedTargetIndex =
        current.groupDate === targetGroupDate && sourceGroupIndex >= 0 && targetIndex > sourceGroupIndex
          ? targetIndex - 1
          : targetIndex;
      const clamped = Math.max(0, Math.min(adjustedTargetIndex, groupLength));
      insertionIndex = groupStart + clamped;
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
  const mutationIdRef = useRef(0);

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

  function persistReorder(nextAlbums: AlbumSummary[], previousAlbums: AlbumSummary[]) {
    mutationIdRef.current += 1;
    const mutationId = mutationIdRef.current;

    void persistAlbumReorder({ albums: nextAlbums }).catch(() => {
      if (mutationId !== mutationIdRef.current) {
        return;
      }

      setAlbums(previousAlbums);
    });
  }

  function handleDropOnGroup(event: DragEvent<HTMLElement>, targetGroupDate: string) {
    event.preventDefault();
    const payload = parseAlbumDragPayload(event.dataTransfer.getData(ALBUM_DRAG_MIME));
    if (!payload) {
      return;
    }

    setAlbums((prev) => {
      const next = moveAlbumToGroup(prev, payload.albumId, targetGroupDate);
      persistReorder(next, prev);
      return next;
    });
  }

  function handleDropOnCard(
    event: DragEvent<HTMLElement>,
    targetGroupDate: string,
    targetIndex: number
  ) {
    event.preventDefault();
    event.stopPropagation();
    const payload = parseAlbumDragPayload(event.dataTransfer.getData(ALBUM_DRAG_MIME));
    if (!payload) {
      return;
    }

    setAlbums((prev) => {
      const next = moveAlbumToGroup(
        prev,
        payload.albumId,
        targetGroupDate,
        targetIndex
      );
      persistReorder(next, prev);
      return next;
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
            <div
              key={album.id}
              onDrop={(event) =>
                handleDropOnCard(
                  event,
                  groupDate,
                  group.findIndex((candidate) => candidate.id === album.id)
                )
              }
              onDragOver={handleDragOver}
            >
              <AlbumCard id={album.id} title={album.title} groupDate={album.groupDate} />
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
