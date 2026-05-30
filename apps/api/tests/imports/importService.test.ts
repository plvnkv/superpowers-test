import { mkdtemp, rm, writeFile, access, mkdir } from "node:fs/promises";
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
});