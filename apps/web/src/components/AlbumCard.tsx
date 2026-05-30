type AlbumCardProps = {
  title: string;
};

export function AlbumCard({ title }: AlbumCardProps) {
  return (
    <article aria-label="album card" draggable={true}>
      <h3>{title}</h3>
    </article>
  );
}
