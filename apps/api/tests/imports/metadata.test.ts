import { describe, expect, it } from "vitest";
import { chooseCaptureDate } from "../../src/modules/imports/metadata";

describe("chooseCaptureDate", () => {
  it("prefers exif capture date", () => {
    const result = chooseCaptureDate({
      exifDate: "2024-01-02T10:00:00.000Z",
      fileModifiedDate: "2024-01-03T10:00:00.000Z"
    });

    expect(result).toEqual({
      captureDate: "2024-01-02T10:00:00.000Z",
      dateSource: "exif"
    });
  });

  it("falls back to file modified date", () => {
    const result = chooseCaptureDate({
      exifDate: null,
      fileModifiedDate: "2024-01-03T10:00:00.000Z"
    });

    expect(result).toEqual({
      captureDate: "2024-01-03T10:00:00.000Z",
      dateSource: "file_modified"
    });
  });
});
