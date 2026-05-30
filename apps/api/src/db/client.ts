import Database from "better-sqlite3";
import { SCHEMA_SQL } from "./schema";

export type SqliteDb = Database.Database;

export function createInMemoryDb(): SqliteDb {
  return new Database(":memory:");
}

export function applySchema(db: SqliteDb): void {
  db.exec(SCHEMA_SQL);
}
