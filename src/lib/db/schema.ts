import type { Database } from "bun:sqlite";

export const bumpVersion = (db: Database): void => {
  db.prepare(
    "UPDATE version_counter SET version = version + 1, updated_at = datetime('now') WHERE id = 1",
  ).run();
};
