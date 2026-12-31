import 'server-only'
import postgres from 'postgres'

const store = globalThis as unknown as { sql?: postgres.Sql }

/** One shared connection pool, opened on first use and kept through hot reloads. */
export function db() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is missing. Copy .env.example to .env')
  return (store.sql ??= postgres(process.env.DATABASE_URL, {
    max: 5,
    prepare: !process.env.DATABASE_URL.includes('-pooler.'), // Neon's shared connections can't keep prepared statements
  }))
}
