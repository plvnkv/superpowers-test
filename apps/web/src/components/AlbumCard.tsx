import type { DragEvent } from "react";
import { ALBUM_DRAG_MIME, serializeAlbumDragPayload } from "../lib/dnd";

type AlbumCardProps = {
  id: string;
  title: string;
  groupDate: string;
};

export function AlbumCard({ id, title, groupDate }: AlbumCardProps) {
  function handleDragStart(event: DragEvent<HTMLElement>) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(
      ALBUM_DRAG_MIME,
      serializeAlbumDragPayload({ albumId: id, groupDate })
    );
  }

  return (
    <article
      aria-label={`album card ${title}`}
      draggable={true}
      onDragStart={handleDragStart}
    >
      <h3>{title}</h3>
    </article>
  );
}
