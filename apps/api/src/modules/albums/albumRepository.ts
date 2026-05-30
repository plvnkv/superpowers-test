import type { SqliteDb } from "../../db/client";

export type AlbumRecord = {
  id: string;
  title: string;
  groupDate: string;
  sortOrder: number;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export class AlbumRepository {
  constructor(private readonly db: SqliteDb) {}

  list(): AlbumRecord[] {
    const statement = this.db.prepare<[], AlbumRecord>(
      `SELECT
        id,
        title,
        group_date AS groupDate,
        sort_order AS sortOrder,
        version,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM albums
      ORDER BY group_date ASC, sort_order ASC, id ASC`
    );

    return statement.all();
  }
}
