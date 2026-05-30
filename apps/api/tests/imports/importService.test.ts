import { mkdtemp, rm, writeFile, access, mkdir, utimes } from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterEach, describe, expect, it } from "vitest";
import { importFiles } from "../../src/modules/imports/importService";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe("importFiles", () => {
  it("copies files and returns grouping/count signals", async () => {
    const root = await mkdtemp(join(tmpdir(), "import-service-test-"));
    tempDirs.push(root);

    const sourceDir = join(root, "source");
    const sourceA = join(sourceDir, "a.jpg");
    const sourceB = join(sourceDir, "b.jpg");

    await mkdir(sourceDir, { recursive: true });
    await writeFile(sourceA, "a");
    await writeFile(sourceB, "b");

    const managedLibraryRoot = join(root, "library");
    const thumbnailRoot = join(root, "thumbs");

    const result = await importFiles({
      sourcePaths: [sourceA, sourceB],
      managedLibraryRoot,
      thumbnailRoot
    });

    expect(result.copiedCount).toBe(2);
    expect(result.failedCount).toBe(0);
    expect(result.albumsCreated).toBe(1);

    expect(result.items).toHaveLength(2);

    await access(result.items[0].managedPath, fsConstants.F_OK);
    await access(result.items[1].managedPath, fsConstants.F_OK);
    await access(result.items[0].thumbnailPath, fsConstants.F_OK);
    await access(result.items[1].thumbnailPath, fsConstants.F_OK);
  });

  it("groups by date and counts only newly created albums when reusing existing ones", async () => {
    const root = await mkdtemp(join(tmpdir(), "import-service-test-"));
    tempDirs.push(root);

    const sourceDir = join(root, "source");
    const sourceA = join(sourceDir, "a.jpg");
    const sourceB = join(sourceDir, "b.jpg");
    const sourceC = join(sourceDir, "c.jpg");

    await mkdir(sourceDir, { recursive: true });
    await writeFile(sourceA, "a");
    await writeFile(sourceB, "b");
    await writeFile(sourceC, "c");

    const firstDate = new Date("2024-01-01T12:00:00.000Z");
    const secondDate = new Date("2024-01-02T08:00:00.000Z");
    await utimes(sourceA, firstDate, firstDate);
    await utimes(sourceB, firstDate, firstDate);
    await utimes(sourceC, secondDate, secondDate);

    const managedLibraryRoot = join(root, "library");
    const thumbnailRoot = join(root, "thumbs");

    const existingAlbumId = "existing-2024-01-01";
    const createdAlbums: Array<{ title: string; groupDate: string }> = [];

    const albumRepository = {
      findByGroupDate(groupDate: string) {
        if (groupDate === "2024-01-01") {
          return {
            id: existingAlbumId,
            title: "2024-01-01",
            groupDate,
            sortOrder: 0,
            version: 0,
            createdAt: firstDate.toISOString(),
            updatedAt: firstDate.toISOString()
          };
        }

        return undefined;
      },
      create(input: { title: string; groupDate: string }) {
        createdAlbums.push(input);
        return {
          id: `created-${input.groupDate}`,
          title: input.title,
          groupDate: input.groupDate,
          sortOrder: 0,
          version: 0,
          createdAt: secondDate.toISOString(),
          updatedAt: secondDate.toISOString()
        };
      }
    };

    const result = await importFiles({
      sourcePaths: [sourceA, sourceB, sourceC],
      managedLibraryRoot,
      thumbnailRoot,
      albumRepository
    });

    expect(result.copiedCount).toBe(3);
    expect(result.failedCount).toBe(0);
    expect(result.albumsCreated).toBe(1);
    expect(createdAlbums).toEqual([{ title: "2024-01-02", groupDate: "2024-01-02" }]);
    expect(result.items.map((item) => item.albumGroupDate)).toEqual([
      "2024-01-01",
      "2024-01-01",
      "2024-01-02"
    ]);
  });
});