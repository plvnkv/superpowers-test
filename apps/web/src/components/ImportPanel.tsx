import type { DragEvent } from "react";

export function ImportPanel() {
  function handleDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
  }

  return (
    <section aria-label="import panel">
      <button type="button">Import folder</button>
      <div
        aria-label="import dropzone"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        Drop photos or folders here
      </div>
    </section>
  );
}
