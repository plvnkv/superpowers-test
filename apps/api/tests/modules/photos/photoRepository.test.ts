import { describe, expect, it } from "vitest";
import { createInMemoryDb } from "../../../src/db/client";
import { PhotoRepository } from "../../../src/modules/photos/photoRepository";

describe("PhotoRepository", () => {
  it("uses id as final tie-breaker when capture_date and created_at are equal", () => {
    const db = createInMemoryDb();
    db.exec(`
      CREATE TABLE photos (
        id TEXT PRIMARY KEY,
        album_id TEXT NOT NULL,
        original_path TEXT NOT NULL,
        managed_path TEXT NOT NULL,
        capture_date TEXT NOT NULL,
        date_source TEXT NOT NULL,
        thumbnail_path TEXT NOT NULL,
        width INTEGER NOT NULL,
        height INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );
    `);

    const insertPhoto = db.prepare(
      `INSERT INTO photos (
        id,
        album_id,
        original_path,
        managed_path,
        capture_date,
        date_source,
        thumbnail_path,
        width,
        height,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    insertPhoto.run(
      "b-id",
      "album-1",
      "/input/b.jpg",
      "/managed/b.jpg",
      "2026-01-01",
      "exif",
      "/thumbs/b.jpg",
      1200,
      800,
      "2026-01-01T00:00:00Z"
    );

    insertPhoto.run(
      "a-id",
      "album-1",
      "/input/a.jpg",
      "/managed/a.jpg",
      "2026-01-01",
      "exif",
      "/thumbs/a.jpg",
      1200,
      800,
      "2026-01-01T00:00:00Z"
    );

    const repository = new PhotoRepository(db);
    const records = repository.listByAlbumId("album-1");

    expect(records.map((record) => record.id)).toEqual(["a-id", "b-id"]);
  });
});
