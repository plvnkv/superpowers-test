import { describe, expect, it } from "vitest";
import { applySchema, createInMemoryDb } from "../../src/db/client";
import { AlbumRepository } from "../../src/modules/albums/albumRepository";
import { reorderAlbum } from "../../src/modules/reorder/reorderService";

describe("reorderAlbum", () => {
  it("reorders albums within the same group with deterministic ordering", () => {
    const db = createInMemoryDb();
    applySchema(db);
    const repository = new AlbumRepository(db);

    repository.create({ id: "a", title: "A", groupDate: "2024-01-01", sortOrder: 0, now: "2026-05-30T10:00:00.000Z" });
    repository.create({ id: "b", title: "B", groupDate: "2024-01-01", sortOrder: 1, now: "2026-05-30T10:00:00.000Z" });
    repository.create({ id: "c", title: "C", groupDate: "2024-01-01", sortOrder: 2, now: "2026-05-30T10:00:00.000Z" });

    const reordered = reorderAlbum({
      albumRepository: repository,
      albumId: "c",
      toGroupDate: "2024-01-01",
      toIndex: 0,
      expectedVersion: 0,
      now: "2026-05-30T10:01:00.000Z"
    });

    expect(reordered.filter((album) => album.groupDate === "2024-01-01").map((album) => album.id)).toEqual([
      "c",
      "a",
      "b"
    ]);
    expect(reordered.filter((album) => album.groupDate === "2024-01-01").map((album) => album.sortOrder)).toEqual([
      0,
      1,
      2
    ]);
    expect(reordered.filter((album) => album.groupDate === "2024-01-01").map((album) => album.version)).toEqual([
      1,
      1,
      1
    ]);
  });

  it("moves an album across groups and reindexes both groups", () => {
    const db = createInMemoryDb();
    applySchema(db);
    const repository = new AlbumRepository(db);

    repository.create({ id: "a", title: "A", groupDate: "2024-01-01", sortOrder: 0, now: "2026-05-30T10:00:00.000Z" });
    repository.create({ id: "b", title: "B", groupDate: "2024-01-01", sortOrder: 1, now: "2026-05-30T10:00:00.000Z" });
    repository.create({ id: "x", title: "X", groupDate: "2024-01-02", sortOrder: 0, now: "2026-05-30T10:00:00.000Z" });
    repository.create({ id: "y", title: "Y", groupDate: "2024-01-02", sortOrder: 1, now: "2026-05-30T10:00:00.000Z" });

    const reordered = reorderAlbum({
      albumRepository: repository,
      albumId: "b",
      toGroupDate: "2024-01-02",
      toIndex: 1,
      expectedVersion: 0,
      now: "2026-05-30T10:01:00.000Z"
    });

    expect(reordered.filter((album) => album.groupDate === "2024-01-01").map((album) => album.id)).toEqual(["a"]);
    expect(reordered.filter((album) => album.groupDate === "2024-01-01").map((album) => album.sortOrder)).toEqual([0]);

    expect(reordered.filter((album) => album.groupDate === "2024-01-02").map((album) => album.id)).toEqual([
      "x",
      "b",
      "y"
    ]);
    expect(reordered.filter((album) => album.groupDate === "2024-01-02").map((album) => album.sortOrder)).toEqual([
      0,
      1,
      2
    ]);

    const moved = reordered.find((album) => album.id === "b");
    expect(moved?.version).toBe(1);
  });

  it("throws on stale expectedVersion", () => {
    const db = createInMemoryDb();
    applySchema(db);
    const repository = new AlbumRepository(db);

    repository.create({ id: "a", title: "A", groupDate: "2024-01-01", sortOrder: 0, now: "2026-05-30T10:00:00.000Z" });

    expect(() =>
      reorderAlbum({
        albumRepository: repository,
        albumId: "a",
        toGroupDate: "2024-01-01",
        toIndex: 0,
        expectedVersion: -1,
        now: "2026-05-30T10:01:00.000Z"
      })
    ).toThrowError(/conflict/i);
  });
});
