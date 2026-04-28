import { Database } from "bun:sqlite";
import { existsSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runMigrations } from "./migrations";

const DB_PATH = path.resolve(process.cwd(), "data", "apollo.db");
const LOCK_PATH = path.resolve(process.cwd(), "data", ".dev.lock");

let _db: Database | null = null;
let _dbInode: number | null = null;
let _lockAcquired = false;

const statInode = (p: string): number | null => {
  try {
    return Number(statSync(p).ino);
  } catch {
    return null;
  }
};

const isPidAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

const releaseLock = (): void => {
  try {
    const raw = readFileSync(LOCK_PATH, "utf-8").trim();
    if (Number(raw) === process.pid) {
      unlinkSync(LOCK_PATH);
    }
  } catch {
    // already gone; nothing to release
  }
};

const isScriptEntry = (): boolean => {
  if (process.env.APOLLO_DB_SKIP_LOCK === "1") {
    return true;
  }
  const entry = process.argv[1] ?? "";
  return entry.includes("/src/scripts/");
};

const acquireSingleInstanceLock = (): void => {
  if (_lockAcquired || isScriptEntry()) {
    return;
  }
  if (existsSync(LOCK_PATH)) {
    const raw = readFileSync(LOCK_PATH, "utf-8").trim();
    const existingPid = Number(raw);
    if (Number.isFinite(existingPid) && existingPid !== process.pid && isPidAlive(existingPid)) {
      throw new Error(
        `another app instance (PID ${existingPid}) already holds ${LOCK_PATH}. Stop it first: kill ${existingPid}`,
      );
    }
  }
  writeFileSync(LOCK_PATH, String(process.pid));
  _lockAcquired = true;

  process.on("exit", releaseLock);
  process.on("SIGINT", () => {
    releaseLock();
    process.exit(130);
  });
  process.on("SIGTERM", () => {
    releaseLock();
    process.exit(143);
  });
};

const openDatabase = (): Database => {
  const db = new Database(DB_PATH, { create: true });
  db.run("PRAGMA journal_mode = WAL");
  db.run("PRAGMA foreign_keys = ON");
  db.run("PRAGMA busy_timeout = 5000");
  runMigrations(db);
  return db;
};

export const getDb = (): Database => {
  const pathInode = statInode(DB_PATH);
  if (_db !== null && pathInode !== null && _dbInode === pathInode) {
    return _db;
  }
  if (_db !== null) {
    _db.close();
    _db = null;
    _dbInode = null;
  }
  acquireSingleInstanceLock();
  _db = openDatabase();
  _dbInode = statInode(DB_PATH);
  return _db;
};
