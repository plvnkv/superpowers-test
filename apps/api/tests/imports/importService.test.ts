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
    expect(result.failures).toEqual([]);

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
    expect(result.failures).toEqual([]);
    expect(createdAlbums).toEqual([{ title: "2024-01-02", groupDate: "2024-01-02" }]);
    expect(result.items.map((item) => item.albumGroupDate)).toEqual([
      "2024-01-01",
      "2024-01-01",
      "2024-01-02"
    ]);
  });

  it("does not create or count albums for failed files and captures failure context", async () => {
    const root = await mkdtemp(join(tmpdir(), "import-service-test-"));
    tempDirs.push(root);

    const sourceDir = join(root, "source");
    const sourceA = join(sourceDir, "a.jpg");

    await mkdir(sourceDir, { recursive: true });
    await writeFile(sourceA, "a");

    const fileDate = new Date("2024-01-03T09:00:00.000Z");
    await utimes(sourceA, fileDate, fileDate);

    const managedLibraryRoot = join(root, "library");
    const thumbnailRoot = join(root, "thumbs");

    const createdAlbums: Array<{ id: string; title: string; groupDate: string }> = [];
    const deletedAlbumIds: string[] = [];

    const albumRepository = {
      findByGroupDate(_groupDate: string) {
        return undefined;
      },
      create(input: { title: string; groupDate: string }) {
        const id = `created-${input.groupDate}`;
        createdAlbums.push({ id, title: input.title, groupDate: input.groupDate });
        return {
          id,
          title: input.title,
          groupDate: input.groupDate,
          sortOrder: 0,
          version: 0,
          createdAt: fileDate.toISOString(),
          updatedAt: fileDate.toISOString()
        };
      },
      deleteById(id: string) {
        deletedAlbumIds.push(id);
      }
    };

    const photoRepository = {
      create() {
        throw new Error("forced photo persistence failure");
      }
    };

    const result = await importFiles({
      sourcePaths: [sourceA],
      managedLibraryRoot,
      thumbnailRoot,
      albumRepository,
      photoRepository
    });

    expect(result.copiedCount).toBe(0);
    expect(result.failedCount).toBe(1);
    expect(result.albumsCreated).toBe(0);
    expect(result.items).toEqual([]);
    expect(createdAlbums).toEqual([
      { id: "created-2024-01-03", title: "2024-01-03", groupDate: "2024-01-03" }
    ]);
    expect(deletedAlbumIds).toEqual(["created-2024-01-03"]);
    expect(result.failures).toEqual([
      { sourcePath: sourceA, message: "forced photo persistence failure" }
    ]);
  });

  it("continues processing remaining files when rollback deletion fails", async () => {
    const root = await mkdtemp(join(tmpdir(), "import-service-test-"));
    tempDirs.push(root);

    const sourceDir = join(root, "source");
    const sourceA = join(sourceDir, "a.jpg");
    const sourceB = join(sourceDir, "b.jpg");

    await mkdir(sourceDir, { recursive: true });
    await writeFile(sourceA, "a");
    await writeFile(sourceB, "b");

    const fileDateA = new Date("2024-01-04T10:00:00.000Z");
    const fileDateB = new Date("2024-01-05T10:00:00.000Z");
    await utimes(sourceA, fileDateA, fileDateA);
    await utimes(sourceB, fileDateB, fileDateB);

    const managedLibraryRoot = join(root, "library");
    const thumbnailRoot = join(root, "thumbs");

    const deletedAlbumIds: string[] = [];

    const albumRepository = {
      findByGroupDate(_groupDate: string) {
        return undefined;
      },
      create(input: { title: string; groupDate: string }) {
        const createdAt = input.groupDate === "2024-01-04" ? fileDateA : fileDateB;

        return {
          id: `created-${input.groupDate}`,
          title: input.title,
          groupDate: input.groupDate,
          sortOrder: 0,
          version: 0,
          createdAt: createdAt.toISOString(),
          updatedAt: createdAt.toISOString()
        };
      },
      deleteById(id: string) {
        deletedAlbumIds.push(id);
        throw new Error("forced rollback delete failure");
      }
    };

    let createCall = 0;
    const photoRepository = {
      create(input: {
        id: string;
        albumId: string;
        originalPath: string;
        managedPath: string;
        captureDate: string;
        dateSource: string;
        thumbnailPath: string;
        width: number;
        height: number;
      }) {
        createCall += 1;
        if (createCall === 1) {
          throw new Error("forced first photo persistence failure");
        }

        return {
          id: input.id,
          albumId: input.albumId,
          originalPath: input.originalPath,
          managedPath: input.managedPath,
          captureDate: input.captureDate,
          dateSource: input.dateSource,
          thumbnailPath: input.thumbnailPath,
          width: input.width,
          height: input.height,
          createdAt: new Date().toISOString()
        };
      }
    };

    const result = await importFiles({
      sourcePaths: [sourceA, sourceB],
      managedLibraryRoot,
      thumbnailRoot,
      albumRepository,
      photoRepository
    });

    expect(result.copiedCount).toBe(1);
    expect(result.failedCount).toBe(1);
    expect(result.albumsCreated).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].sourcePath).toBe(sourceB);
    expect(deletedAlbumIds).toEqual(["created-2024-01-04"]);
    expect(result.failures).toEqual([
      { sourcePath: sourceA, message: "forced first photo persistence failure" }
    ]);
  });
});
