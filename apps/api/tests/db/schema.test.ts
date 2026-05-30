import { describe, expect, it } from "vitest";
import { applySchema, createInMemoryDb } from "../../src/db/client";

describe("schema", () => {
  it("creates albums/photos/import_jobs tables", () => {
    const db = createInMemoryDb();
    applySchema(db);

    const names = db
      .prepare<[], { name: string }>(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
      )
      .all()
      .map((row) => row.name);

    expect(names).toContain("albums");
    expect(names).toContain("photos");
    expect(names).toContain("import_jobs");
  });

  it("enforces flat albums (no parent_album_id)", () => {
    const db = createInMemoryDb();
    applySchema(db);

    const columns = db
      .prepare<[], { name: string }>("PRAGMA table_info(albums)")
      .all()
      .map((column) => column.name);

    expect(columns).not.toContain("parent_album_id");
  });

  it("creates required indexes for albums and photos", () => {
    const db = createInMemoryDb();
    applySchema(db);

    const indexRows = db
      .prepare<[], { name: string; sql: string | null }>(
        "SELECT name, sql FROM sqlite_master WHERE type='index' ORDER BY name"
      )
      .all();

    const albumUniqueIndex = indexRows.find(
      (indexRow) => indexRow.name === "idx_albums_group_date_sort_order_unique"
    );
    const photosCompositeIndex = indexRows.find(
      (indexRow) => indexRow.name === "idx_photos_album_id_capture_date_created_at_id"
    );

    expect(albumUniqueIndex?.sql?.replace(/\s+/g, " ").trim()).toBe(
      "CREATE UNIQUE INDEX idx_albums_group_date_sort_order_unique ON albums(group_date, sort_order)"
    );
    expect(photosCompositeIndex?.sql?.replace(/\s+/g, " ").trim()).toBe(
      "CREATE INDEX idx_photos_album_id_capture_date_created_at_id ON photos(album_id, capture_date, created_at, id)"
    );
  });

  it("enforces unique group_date + sort_order for albums", () => {
    const db = createInMemoryDb();
    applySchema(db);

    const insertAlbum = db.prepare(
      `INSERT INTO albums (id, title, group_date, sort_order, version, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    insertAlbum.run("album-a", "Album A", "2026-01-01", 1, 0, "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z");

    expect(() => {
      insertAlbum.run(
        "album-b",
        "Album B",
        "2026-01-01",
        1,
        0,
        "2026-01-01T00:00:00Z",
        "2026-01-01T00:00:00Z"
      );
    }).toThrow(/UNIQUE constraint failed: albums.group_date, albums.sort_order/);
  });
});
