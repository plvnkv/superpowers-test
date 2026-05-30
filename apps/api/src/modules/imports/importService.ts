import { copyFile, mkdir, stat } from "node:fs/promises";
import { basename, join } from "node:path";
import { randomUUID } from "node:crypto";
import type { AlbumRepository } from "../albums/albumRepository";
import type { PhotoRepository } from "../photos/photoRepository";
import { chooseCaptureDate } from "./metadata";
import { generateThumbnail } from "./thumbnailService";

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
};

export async function importFiles(input: {
  sourcePaths: string[];
  managedLibraryRoot: string;
  thumbnailRoot: string;
  albumRepository?: AlbumRepository;
  photoRepository?: PhotoRepository;
}): Promise<ImportResult> {
  await mkdir(input.managedLibraryRoot, { recursive: true });
  await mkdir(input.thumbnailRoot, { recursive: true });

  let copiedCount = 0;
  let failedCount = 0;
  let albumsCreated = 0;
  const albumIdByGroupDate = new Map<string, string>();
  const items: ImportResultItem[] = [];

  for (const [index, sourcePath] of input.sourcePaths.entries()) {
    try {
      const sourceStats = await stat(sourcePath);
      const capture = chooseCaptureDate({
        exifDate: null,
        fileModifiedDate: sourceStats.mtime.toISOString()
      });
      const albumGroupDate = capture.captureDate.slice(0, 10);

      let albumId = albumIdByGroupDate.get(albumGroupDate);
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
            albumsCreated += 1;
          }
        } else {
          albumId = `album-${albumGroupDate}`;
          albumsCreated += 1;
        }

        albumIdByGroupDate.set(albumGroupDate, albumId);
      }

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

      copiedCount += 1;
      items.push({ sourcePath, managedPath, thumbnailPath, albumGroupDate });
    } catch {
      failedCount += 1;
    }
  }

  return {
    copiedCount,
    failedCount,
    albumsCreated,
    items
  };
}