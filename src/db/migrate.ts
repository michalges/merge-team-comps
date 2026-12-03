import { sql } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import path from "path";

import { logger } from "@/lib/logger";

import { db } from ".";

const MIGRATIONS_FOLDER = path.resolve(__dirname, "../../drizzle");
const MIGRATIONS_SCHEMA = "drizzle";
const MIGRATIONS_TABLE = "__drizzle_migrations";

async function hasTable(schemaName: string, tableName: string) {
  const [tableRow] = await db.execute<{ exists: boolean }>(
    sql`select to_regclass(${`${schemaName}.${tableName}`}) is not null as exists`,
  );
  return tableRow?.exists === true;
}

/**
 * Databases created with `drizzle-kit push` already have the baseline schema
 * but no migration history; record the baseline so it isn't re-run.
 */
async function markBaselineAsAppliedIfNeeded() {
  const isUntrackedExistingDatabase =
    !(await hasTable(MIGRATIONS_SCHEMA, MIGRATIONS_TABLE)) &&
    (await hasTable("public", "troops"));
  if (!isUntrackedExistingDatabase) {
    return;
  }

  const [baselineMigration] = readMigrationFiles({
    migrationsFolder: MIGRATIONS_FOLDER,
  });
  if (!baselineMigration) {
    return;
  }

  logger.info(
    "Existing database without migration history, marking baseline as applied",
  );
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`create schema if not exists ${sql.identifier(MIGRATIONS_SCHEMA)}`,
    );
    await tx.execute(sql`
      create table if not exists ${sql.identifier(MIGRATIONS_SCHEMA)}.${sql.identifier(MIGRATIONS_TABLE)} (
        id serial primary key,
        hash text not null,
        created_at bigint
      )
    `);
    await tx.execute(sql`
      insert into ${sql.identifier(MIGRATIONS_SCHEMA)}.${sql.identifier(MIGRATIONS_TABLE)} (hash, created_at)
      values (${baselineMigration.hash}, ${baselineMigration.folderMillis})
    `);
  });
}

async function main() {
  await markBaselineAsAppliedIfNeeded();
  await migrate(db, {
    migrationsFolder: MIGRATIONS_FOLDER,
    migrationsSchema: MIGRATIONS_SCHEMA,
    migrationsTable: MIGRATIONS_TABLE,
  });
  logger.success("Migrations applied");
  process.exit(0);
}

main().catch((error) => {
  logger.error("Migration failed", error);
  process.exit(1);
});
