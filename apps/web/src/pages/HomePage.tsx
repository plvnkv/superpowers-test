import { AlbumCard } from "../components/AlbumCard";
import { ImportPanel } from "../components/ImportPanel";

export function HomePage() {
  return (
    <main>
      <h1>Photo Organizer</h1>
      <ImportPanel />
      <section>
        <h2>2024-01-01</h2>
        <AlbumCard title="New Year" />
      </section>
    </main>
  );
}
