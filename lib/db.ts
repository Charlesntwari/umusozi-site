import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// With DATABASE_URL set, the site uses that Postgres (Supabase).
// Without it, a small Postgres runs inside the app and keeps its files in .data, so no account is needed.
export type Row = Record<string, unknown>;
export type Query = <T = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
export interface Db { query: Query; tx<T>(run: (query: Query) => Promise<T>): Promise<T> }

async function remote(url: string): Promise<Db> {
  const { default: postgres } = await import('postgres');
  // prepare: false is needed by Supabase's transaction pooler. Dates stay as plain YYYY-MM-DD text.
  const sql = postgres(url, { prepare: false, max: 5, types: { date: { to: 1082, from: [1082], serialize: (v: string) => v, parse: (v: string) => v } } });
  return {
    query: async (text, params = []) => (await sql.unsafe(text, params as never[])) as never,
    tx: run => sql.begin(t => run(async (text, params = []) => (await t.unsafe(text, params as never[])) as never)) as never,
  };
}

export async function embedded(dir?: string): Promise<Db> {
  const { PGlite, types } = await import('@electric-sql/pglite');
  if (dir) mkdirSync(dir, { recursive: true });
  const pg = await PGlite.create({ dataDir: dir, parsers: { [types.DATE]: v => v } });
  const [found] = (await pg.query<{ t: string | null }>(`select to_regclass('public.bookings')::text as t`)).rows;
  if (!found?.t) {
    const folder = join(process.cwd(), 'supabase/migrations');
    for (const file of readdirSync(folder).sort()) await pg.exec(readFileSync(join(folder, file), 'utf8'));
  }
  return {
    query: async (text, params = []) => (await pg.query(text, params)).rows as never,
    tx: run => pg.transaction(t => run(async (text, params = []) => (await t.query(text, params)).rows as never)) as never,
  };
}

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) return remote(url);
  if (process.env.VERCEL) throw new Error('DATABASE_URL is missing. The built-in database only works on your own computer.');
  const local = await embedded(join(process.cwd(), '.data/db'));
  const { addSamples } = await import('./samples');
  await addSamples(local);
  return local;
}

const store = globalThis as typeof globalThis & { umusoziDb?: Promise<Db> };
export const setDb = (db: Db) => { store.umusoziDb = Promise.resolve(db); };
export function getDb(): Promise<Db> {
  store.umusoziDb ??= open().catch(e => { store.umusoziDb = undefined; throw e; });
  return store.umusoziDb;
}
