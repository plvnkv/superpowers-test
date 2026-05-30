import type { SqliteDb } from "../../db/client";

export type PhotoRecord = {
  id: string;
  albumId: string;
  originalPath: string;
  managedPath: string;
  captureDate: string;
  dateSource: string;
  thumbnailPath: string;
  width: number;
  height: number;
  createdAt: string;
};

export class PhotoRepository {
  constructor(private readonly db: SqliteDb) {}

  listByAlbumId(albumId: string): PhotoRecord[] {
    const statement = this.db.prepare<[string], PhotoRecord>(
      `SELECT
        id,
        album_id AS albumId,
        original_path AS originalPath,
        managed_path AS managedPath,
        capture_date AS captureDate,
        date_source AS dateSource,
        thumbnail_path AS thumbnailPath,
        width,
        height,
        created_at AS createdAt
      FROM photos
      WHERE album_id = ?
      ORDER BY capture_date ASC, created_at ASC, id ASC`
    );

    return statement.all(albumId);
  }
}
