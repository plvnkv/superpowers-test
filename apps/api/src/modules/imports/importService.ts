import { copyFile, mkdir, stat } from "node:fs/promises";
import { basename, join } from "node:path";
import { randomUUID } from "node:crypto";
import type { AlbumRepository } from "../albums/albumRepository";
import type { PhotoRepository } from "../photos/photoRepository";
import { chooseCaptureDate } from "./metadata";
import { generateThumbnail } from "./thumbnailService";

type AlbumRepositoryPort = Pick<AlbumRepository, "findByGroupDate" | "create"> & {
  deleteById?: AlbumRepository["deleteById"];
};

type PhotoRepositoryPort = Pick<PhotoRepository, "create">;

export type ImportResultItem = {
  sourcePath: string;
  managedPath: string;
  thumbnailPath: string;
  albumGroupDate: string;
};

export type ImportResult = {
  copiedCount: number;
  failedCount: number;
  albumsCreated: number;
  items: ImportResultItem[];
  failures: Array<{ sourcePath: string; message: string }>;
};

export async function importFiles(input: {
  sourcePaths: string[];
  managedLibraryRoot: string;
  thumbnailRoot: string;
  albumRepository?: AlbumRepositoryPort;
  photoRepository?: PhotoRepositoryPort;
}): Promise<ImportResult> {
  await mkdir(input.managedLibraryRoot, { recursive: true });
  await mkdir(input.thumbnailRoot, { recursive: true });

  let copiedCount = 0;
  let failedCount = 0;
  let albumsCreated = 0;
  const albumIdByGroupDate = new Map<string, string>();
  const items: ImportResultItem[] = [];
  const failures: Array<{ sourcePath: string; message: string }> = [];

  for (const [index, sourcePath] of input.sourcePaths.entries()) {
    let createdAlbumId: string | undefined;
    let cachedAlbumId: string | undefined;
    let albumGroupDate = "";

    try {
      const sourceStats = await stat(sourcePath);
      const capture = chooseCaptureDate({
        exifDate: null,
        fileModifiedDate: sourceStats.mtime.toISOString()
      });
      albumGroupDate = capture.captureDate.slice(0, 10);
      cachedAlbumId = albumIdByGroupDate.get(albumGroupDate);

      const managedPath = join(
        input.managedLibraryRoot,
        `${Date.now()}-${index}-${basename(sourcePath)}`
      );
      await copyFile(sourcePath, managedPath);

      const photoId = randomUUID();
      const thumbnailPath = await generateThumbnail({
        sourcePath: managedPath,
        thumbnailRoot: input.thumbnailRoot,
        photoId
      });

      let albumId = cachedAlbumId;
      if (!albumId) {
        if (input.albumRepository) {
          const existingAlbum = input.albumRepository.findByGroupDate(albumGroupDate);
          if (existingAlbum) {
            albumId = existingAlbum.id;
          } else {
            const createdAlbum = input.albumRepository.create({
              title: albumGroupDate,
              groupDate: albumGroupDate
            });
            albumId = createdAlbum.id;
            createdAlbumId = createdAlbum.id;
          }
        } else {
          albumId = `album-${albumGroupDate}`;
        }
      }

      if (input.photoRepository) {
        input.photoRepository.create({
          id: photoId,
          albumId,
          originalPath: sourcePath,
          managedPath,
          captureDate: capture.captureDate,
          dateSource: capture.dateSource,
          thumbnailPath,
          width: 0,
          height: 0
        });
      }

      if (!cachedAlbumId && albumId) {
        albumIdByGroupDate.set(albumGroupDate, albumId);
      }

      if (createdAlbumId || (!input.albumRepository && !cachedAlbumId)) {
        albumsCreated += 1;
      }

      copiedCount += 1;
      items.push({ sourcePath, managedPath, thumbnailPath, albumGroupDate });

      createdAlbumId = undefined;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (createdAlbumId && input.albumRepository?.deleteById) {
        try {
          input.albumRepository.deleteById(createdAlbumId);
        } catch {
          // Keep the original failure reason and continue processing remaining files.
        }
      }

      failures.push({ sourcePath, message });
      failedCount += 1;
    }
  }

  return {
    copiedCount,
    failedCount,
    albumsCreated,
    items,
    failures
  };
}
