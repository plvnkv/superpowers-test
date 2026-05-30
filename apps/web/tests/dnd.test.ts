import { describe, expect, it } from "vitest";
import {
  parseAlbumDragPayload,
  serializeAlbumDragPayload,
  type AlbumDragPayload
} from "../src/lib/dnd";

describe("dnd payload helpers", () => {
  it("round-trips album drag payload", () => {
    const payload: AlbumDragPayload = {
      albumId: "album-1",
      groupDate: "2024-01-01"
    };

    const serialized = serializeAlbumDragPayload(payload);
    const parsed = parseAlbumDragPayload(serialized);

    expect(parsed).toEqual(payload);
  });

  it("returns null for malformed payload", () => {
    expect(parseAlbumDragPayload("not-json")).toBeNull();
    expect(parseAlbumDragPayload(JSON.stringify({ albumId: 1 }))).toBeNull();
  });
});
