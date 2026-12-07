import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForDb = globalThis as unknown as { pool?: Pool }

// Vercel sets VERCEL_ENV. Preview and development deployments must never reach the
// production database, even if DATABASE_URL_PRODUCTION is (wrongly) exposed to them.
// Production, and any environment that does not identify itself, keeps the
// existing behaviour so the live store is unaffected.
const isNonProductionDeployment = process.env.VERCEL_ENV === 'preview' || process.env.VERCEL_ENV === 'development'

const connectionString = isNonProductionDeployment
  ? process.env.DATABASE_URL
  : process.env.DATABASE_URL_PRODUCTION ?? process.env.DATABASE_URL

if (!connectionString) {
  throw new Error(isNonProductionDeployment
    ? 'DATABASE_URL must be configured for preview/development deployments (the production database is never used there)'
    : 'DATABASE_URL_PRODUCTION or DATABASE_URL must be configured')
}

if (isNonProductionDeployment && process.env.DATABASE_URL_PRODUCTION && connectionString === process.env.DATABASE_URL_PRODUCTION) {
  throw new Error('Refusing to start: this preview/development deployment points DATABASE_URL at the production database')
}

export const pool = globalForDb.pool ?? new Pool({
  connectionString,
  max: 3,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 5_000,
  allowExitOnIdle: true,
})

// Reuse warm-instance connections in both development and serverless runtimes.
globalForDb.pool = pool

export const db = drizzle(pool, { schema })
