import { copyFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";

export function buildThumbnailPath(thumbnailRoot: string, photoId: string): string {
  return join(thumbnailRoot, `${photoId}.jpg`);
}

export async function generateThumbnail(input: {
  sourcePath: string;
  thumbnailRoot: string;
  photoId: string;
}): Promise<string> {
  const thumbnailPath = buildThumbnailPath(input.thumbnailRoot, input.photoId);
  await mkdir(dirname(thumbnailPath), { recursive: true });
  await copyFile(input.sourcePath, thumbnailPath);
  return thumbnailPath;
}
