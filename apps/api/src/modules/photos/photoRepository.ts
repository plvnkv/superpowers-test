import type { SqliteDb } from "../../db/client";
import { randomUUID } from "node:crypto";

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

export type CreatePhotoInput = {
  id?: string;
  albumId: string;
  originalPath: string;
  managedPath: string;
  captureDate: string;
  dateSource: string;
  thumbnailPath: string;
  width: number;
  height: number;
  createdAt?: string;
};

export class PhotoRepository {
  constructor(private readonly db: SqliteDb) {}

  create(input: CreatePhotoInput): PhotoRecord {
    const id = input.id ?? randomUUID();
    const createdAt = input.createdAt ?? new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO photos (
          id,
          album_id,
          original_path,
          managed_path,
          capture_date,
          date_source,
          thumbnail_path,
          width,
          height,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.albumId,
        input.originalPath,
        input.managedPath,
        input.captureDate,
        input.dateSource,
        input.thumbnailPath,
        input.width,
        input.height,
        createdAt
      );

    return {
      id,
      albumId: input.albumId,
      originalPath: input.originalPath,
      managedPath: input.managedPath,
      captureDate: input.captureDate,
      dateSource: input.dateSource,
      thumbnailPath: input.thumbnailPath,
      width: input.width,
      height: input.height,
      createdAt
    };
  }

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
