import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

  const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing in .env");
}

export const pool = new Pool({
  connectionString: databaseUrl,
  ssl: false, // Local PostgreSQL
});