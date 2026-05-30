import { describe, expect, it } from "vitest";
import { createInMemoryDb } from "../../../src/db/client";
import { AlbumRepository } from "../../../src/modules/albums/albumRepository";

describe("AlbumRepository", () => {
  it("uses id as final tie-breaker when group_date and sort_order are equal", () => {
    const db = createInMemoryDb();
    db.exec(`
      CREATE TABLE albums (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        group_date TEXT NOT NULL,
        sort_order INTEGER NOT NULL,
        version INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);

    const insertAlbum = db.prepare(
      `INSERT INTO albums (id, title, group_date, sort_order, version, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    insertAlbum.run("b-id", "Album B", "2026-01-01", 1, 0, "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z");
    insertAlbum.run("a-id", "Album A", "2026-01-01", 1, 0, "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z");

    const repository = new AlbumRepository(db);
    const records = repository.list();

    expect(records.map((record) => record.id)).toEqual(["a-id", "b-id"]);
  });
});
