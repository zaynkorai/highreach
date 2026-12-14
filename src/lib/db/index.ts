import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.ts";

function getConnectionString(): string | undefined {
    return process.env.DATABASE_URL || process.env.POSTGRES_URL;
}

const globalForDb = globalThis as unknown as {
    pgPool: Pool | undefined;
};

export const pool =
    globalForDb.pgPool ??
    new Pool({
        connectionString: getConnectionString(),
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
    });

if (process.env.NODE_ENV !== "production") {
    globalForDb.pgPool = pool;
}

export const db = drizzle(pool, { schema });
export type Database = typeof db;
export * from "./schema.ts";
