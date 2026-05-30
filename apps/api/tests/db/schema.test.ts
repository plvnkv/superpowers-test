import { describe, expect, it } from "vitest";
import { applySchema, createInMemoryDb } from "../../src/db/client";

describe("schema", () => {
  it("creates albums/photos/import_jobs tables", () => {
    const db = createInMemoryDb();
    applySchema(db);

    const names = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all()
      .map((row: { name: string }) => row.name);

    expect(names).toContain("albums");
    expect(names).toContain("photos");
    expect(names).toContain("import_jobs");
  });

  it("enforces flat albums (no parent_album_id)", () => {
    const db = createInMemoryDb();
    applySchema(db);

    const columns = db
      .prepare("PRAGMA table_info(albums)")
      .all()
      .map((column: { name: string }) => column.name);

    expect(columns).not.toContain("parent_album_id");
  });
});
