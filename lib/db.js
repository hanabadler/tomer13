/**
 * Server-only DB access.
 * Uses Postgres when DATABASE_URL is set (published app); otherwise in-memory PGlite.
 */
import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
let pool;
let local;
let migrated = false;

export function storageMode() {
  return databaseUrl !== "" ? "postgres" : "local";
}

export async function sql(text, params = []) {
  await ensureMigrated();
  if (databaseUrl !== "") {
    pool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await pool.query(text, params)).rows;
  }

  local ??= startLocal().catch((error) => {
    local = undefined;
    throw error;
  });
  return (await (await local).query(text, params)).rows;
}

async function migrationFiles() {
  return (await readdir("migrations").catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();
}

async function ensureMigrated() {
  if (migrated) return;
  if (databaseUrl !== "") {
    pool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    await pool.query(`
      create table if not exists schema_migrations (
        filename text primary key,
        applied_at timestamptz not null default now()
      )
    `);
    const applied = new Set(
      (await pool.query("select filename from schema_migrations")).rows.map((r) => r.filename),
    );
    for (const file of await migrationFiles()) {
      if (applied.has(file)) continue;
      const body = await readFile(`migrations/${file}`, "utf8");
      const client = await pool.connect();
      try {
        await client.query("begin");
        await client.query(body);
        await client.query("insert into schema_migrations (filename) values ($1)", [file]);
        await client.query("commit");
      } catch (err) {
        await client.query("rollback");
        throw err;
      } finally {
        client.release();
      }
    }
    migrated = true;
    return;
  }

  // Local path migrates inside startLocal; mark after first sql() resolves local.
  if (!local) {
    local = startLocal().catch((error) => {
      local = undefined;
      throw error;
    });
    await local;
  }
  migrated = true;
}

async function startLocal() {
  const db = new PGlite();
  for (const file of await migrationFiles()) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  return db;
}
