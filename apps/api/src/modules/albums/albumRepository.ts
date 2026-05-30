import type { SqliteDb } from "../../db/client";
import { randomUUID } from "node:crypto";

export type AlbumRecord = {
  id: string;
  title: string;
  groupDate: string;
  sortOrder: number;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type CreateAlbumInput = {
  id?: string;
  title: string;
  groupDate: string;
  sortOrder?: number;
  now?: string;
};

export type AlbumReorderUpdate = {
  id: string;
  groupDate: string;
  sortOrder: number;
  expectedVersion: number;
};

export class AlbumRepository {
  constructor(private readonly db: SqliteDb) {}

  applyReorderUpdates(updates: AlbumReorderUpdate[], now: string): void {
    if (updates.length === 0) {
      return;
    }

    const setTemporaryOrder = this.db.prepare(
      `UPDATE albums
       SET sort_order = ?,
           updated_at = ?
       WHERE id = ?
         AND version = ?`
    );

    const applyFinalOrder = this.db.prepare(
      `UPDATE albums
       SET group_date = ?,
           sort_order = ?,
           version = version + 1,
           updated_at = ?
       WHERE id = ?`
    );

    const applyInTransaction = this.db.transaction(() => {
      for (const [index, update] of updates.entries()) {
        const temporarySortOrder = -1_000_000 - index;
        const result = setTemporaryOrder.run(
          temporarySortOrder,
          now,
          update.id,
          update.expectedVersion
        );

        if (result.changes !== 1) {
          throw new Error("conflict: stale version");
        }
      }

      for (const update of updates) {
        applyFinalOrder.run(update.groupDate, update.sortOrder, now, update.id);
      }
    });

    applyInTransaction();
  }

  findByGroupDate(groupDate: string): AlbumRecord | undefined {
    const statement = this.db.prepare<[string], AlbumRecord>(
      `SELECT
        id,
        title,
        group_date AS groupDate,
        sort_order AS sortOrder,
        version,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM albums
      WHERE group_date = ?
      ORDER BY sort_order ASC, id ASC
      LIMIT 1`
    );

    return statement.get(groupDate);
  }

  create(input: CreateAlbumInput): AlbumRecord {
    const now = input.now ?? new Date().toISOString();
    const id = input.id ?? randomUUID();

    const nextSortOrderRow = this.db
      .prepare<[string], { nextSortOrder: number }>(
        `SELECT COALESCE(MAX(sort_order) + 1, 0) AS nextSortOrder
         FROM albums
         WHERE group_date = ?`
      )
      .get(input.groupDate);

    const sortOrder = input.sortOrder ?? nextSortOrderRow?.nextSortOrder ?? 0;

    this.db
      .prepare(
        `INSERT INTO albums (
          id,
          title,
          group_date,
          sort_order,
          version,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, 0, ?, ?)`
      )
      .run(id, input.title, input.groupDate, sortOrder, now, now);

    return {
      id,
      title: input.title,
      groupDate: input.groupDate,
      sortOrder,
      version: 0,
      createdAt: now,
      updatedAt: now
    };
  }

  deleteById(id: string): void {
    this.db.prepare("DELETE FROM albums WHERE id = ?").run(id);
  }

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
