import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

import { config } from 'dotenv';
import { Pool } from 'pg';

config({ path: '.env.local', quiet: true });

export type IntegrationTestDatabase = {
  connectionString: string;
  dispose: () => Promise<void>;
};

function getDatabaseIdentity(databaseUrl: string) {
  const parsedUrl = new URL(databaseUrl);
  const hostname = parsedUrl.hostname.replace('-pooler.', '.');
  const port = parsedUrl.port || '5432';

  return `${hostname}:${port}${parsedUrl.pathname}`;
}

function getTestDatabaseUrl() {
  const testDatabaseUrl = process.env.TEST_DATABASE_URL;
  const applicationDatabaseUrl = process.env.DATABASE_URL;

  if (!testDatabaseUrl) {
    throw new Error(
      'TEST_DATABASE_URL is required for integration tests. Use a dedicated test database or Neon branch.',
    );
  }

  if (!applicationDatabaseUrl) {
    throw new Error('DATABASE_URL is required to verify test database isolation.');
  }

  if (
    getDatabaseIdentity(testDatabaseUrl) ===
    getDatabaseIdentity(applicationDatabaseUrl)
  ) {
    throw new Error(
      'TEST_DATABASE_URL must point to a different database or Neon branch than DATABASE_URL.',
    );
  }

  return testDatabaseUrl;
}

async function applyMigrations(pool: Pool) {
  const migrationsDirectory = path.join(process.cwd(), 'prisma', 'migrations');
  const migrationNames = (await readdir(migrationsDirectory, {
    withFileTypes: true,
  }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  for (const migrationName of migrationNames) {
    const migrationPath = path.join(
      migrationsDirectory,
      migrationName,
      'migration.sql',
    );
    const migrationSql = await readFile(migrationPath, 'utf8');

    await pool.query(migrationSql);
  }
}

async function ensureDatabaseIsMigrated(pool: Pool) {
  const result = await pool.query<{ users_table: string | null }>(
    `SELECT to_regclass('public."User"') AS users_table`,
  );

  if (!result.rows[0]?.users_table) {
    await applyMigrations(pool);
  }
}

async function clearTestDatabase(pool: Pool) {
  await pool.query(`
    TRUNCATE TABLE
      "EmailVerificationToken",
      "PasswordResetToken",
      "StockMovement",
      "PurchaseOrderItem",
      "PurchaseOrder",
      "InventoryStock",
      "Product",
      "Category",
      "Supplier",
      "Warehouse",
      "User"
    RESTART IDENTITY CASCADE
  `);
  await pool.query(
    'ALTER SEQUENCE "public"."purchase_order_number_seq" RESTART WITH 1',
  );
}

export async function createIntegrationTestDatabase(): Promise<IntegrationTestDatabase> {
  const databaseUrl = getTestDatabaseUrl();
  const pool = new Pool({ connectionString: databaseUrl });

  try {
    await ensureDatabaseIsMigrated(pool);
    await clearTestDatabase(pool);
  } catch (error) {
    await pool.end();
    throw error;
  }

  process.env.DATABASE_URL = databaseUrl;

  return {
    connectionString: databaseUrl,
    dispose: async () => {
      try {
        await clearTestDatabase(pool);
      } finally {
        await pool.end();
      }
    },
  };
}
