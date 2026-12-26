// Saves, publishes and reads what the owner changed. Callers must check the login first (app/owner/site/actions.ts).
import { getDb } from './db';
import { NOTHING, bannerState, change, differences, merge, type Banner, type Changes, type Content, type Data } from './content';

/** 42P01: supabase/migrations/0002_site.sql hasn't been run yet. */
export const notReady = (e: unknown) => (e as { code?: string } | null)?.code === '42P01';
let told = false;
async function orElse<T>(read: () => Promise<T>, fallback: T): Promise<T> {
  try { return await read(); } catch (e) {
    if (!notReady(e)) throw e;
    if (!told) console.error('The tables for the Website pages are missing. Run supabase/migrations/0002_site.sql, or restart the site if it uses the built-in database. Showing the defaults.');
    told = true;
    return fallback;
  }
}
const latest = async (): Promise<Data> => (await (await getDb()).query<{ data: Data }>('select data from site_versions order by id desc limit 1'))[0]?.data ?? NOTHING;
/** What guests see. Bookings always use this, never the draft. */
export const published = async (): Promise<Content> => merge((await orElse(latest, NOTHING)).values);

export async function readDraft(): Promise<{ data: Data; rev: number; changed: string[] }> {
  const live = await latest(), [d] = await (await getDb()).query<{ data: Data; rev: number }>('select data, rev from site_draft');
  const data = d?.data ?? live;
  return { data, rev: d?.rev ?? 0, changed: differences(data.values, live.values) };
}
export const drafted = async (): Promise<Content> => merge((await orElse(readDraft, { data: NOTHING, rev: 0, changed: [] })).data.values);

/** Replaces the draft, unless someone saved after this page was opened. The data goes in as text: the two database drivers treat JSON differently. */
async function put(data: Data, rev: number): Promise<boolean> {
  const { query } = await getDb(), json = JSON.stringify(data);
  const rows = rev === 0
    ? await query('insert into site_draft (data) values ($1::text::jsonb) on conflict (id) do nothing returning rev', [json])
    : await query('update site_draft set data = $1::text::jsonb, rev = rev + 1, updated_at = now() where rev = $2::int returning rev', [json, rev]);
  return rows.length > 0;
}
export type Saved = 'ok' | 'stale';
export async function saveDraft(next: Changes, rev: number, stillRight: string[] = []): Promise<Saved> {
  const d = await readDraft();
  return d.rev === rev && (await put(change(d.data, next, stillRight), rev)) ? 'ok' : 'stale';
}
export async function discardDraft(rev: number): Promise<Saved> { return (await put(await latest(), rev)) ? 'ok' : 'stale'; }
export async function publish(rev: number): Promise<Saved> {
  const rows = await (await getDb()).query('insert into site_versions (data) select data from site_draft where rev = $1::int returning id', [rev]);
  return rows.length ? 'ok' : 'stale';
}
export interface Version { id: number; published_at: Date; changes: number }
export async function versions(): Promise<Version[]> {
  const rows = await (await getDb()).query<{ id: number; published_at: Date; data: Data }>('select * from site_versions order by id desc limit 31');
  return rows.slice(0, 30).map((r, i) => ({ id: r.id, published_at: r.published_at, changes: differences(r.data.values, rows[i + 1]?.data.values ?? {}).length }));
}
/** Puts an earlier version in the draft. 0 is the site without any changes. */
export async function restore(id: number, rev: number): Promise<Saved> {
  if (id === 0) return (await put(NOTHING, rev)) ? 'ok' : 'stale';
  const [v] = await (await getDb()).query<{ data: Data }>('select data from site_versions where id = $1::int', [id]);
  return v && (await put(v.data, rev)) ? 'ok' : 'stale';
}

// ---- Banners: each one is published by itself ----
export interface SavedBanner { id: string; draft: Banner; live: Banner | null }
const ORDER = 'order by coalesce(live_at, updated_at) desc, updated_at desc';
export const banners = async () => (await getDb()).query<SavedBanner>(`select id, draft, live from banners ${ORDER}`);
export async function saveBanner(id: string | null, b: Banner): Promise<string | null> {
  const { query } = await getDb(), json = JSON.stringify(b);
  const [row] = id ? await query<{ id: string }>('update banners set draft = $2::text::jsonb, updated_at = now() where id = $1::uuid returning id', [id, json])
    : await query<{ id: string }>('insert into banners (draft) values ($1::text::jsonb) returning id', [json]);
  return row?.id ?? null;
}
export const publishBanner = async (id: string) => { await (await getDb()).query('update banners set live = draft, live_at = now() where id = $1::uuid', [id]); };
export const hideBanner = async (id: string) => { await (await getDb()).query('update banners set live = null, live_at = null where id = $1::uuid', [id]); };
export const deleteBanner = async (id: string) => { await (await getDb()).query('delete from banners where id = $1::uuid', [id]); };
/** The banners to show now. A preview also shows drafts, and those that start later. */
export async function activeBanners(preview: boolean): Promise<{ strip?: Banner; large: Banner[] }> {
  const all = (await orElse(banners, [])).map(b => (preview ? b.draft : b.live)).filter((b): b is Banner => !!b && (preview ? bannerState(b) !== 'over' : bannerState(b) === 'on'));
  return { strip: all.find(b => b.kind === 'strip'), large: all.filter(b => b.kind === 'large').slice(0, 3) };
}

// ---- Photos ----
const MAX_BYTES = 3_000_000;
/** The real type, from the first bytes. The name and type a browser sends can't be trusted. */
export function imageType(b: Uint8Array): string | null {
  const at = (i: number, ...x: number[]) => x.every((v, k) => b[i + k] === v);
  if (at(0, 0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  return at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50) ? 'image/webp' : null;
}
export async function saveImage(bytes: Uint8Array): Promise<{ src: string } | { error: string }> {
  const type = imageType(bytes);
  if (!type) return { error: 'Choose a JPEG, PNG or WebP photo.' };
  if (bytes.length > MAX_BYTES) return { error: 'This photo is too large. Choose one under 3 MB.' };
  const [row] = await (await getDb()).query<{ id: string }>(`insert into images (type, bytes) values ($1, decode($2, 'base64')) returning id`, [type, Buffer.from(bytes).toString('base64')]);
  return { src: `/img/u/${row!.id}` };
}
export async function getImage(id: string): Promise<{ type: string; bytes: Buffer } | null> {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return null;
  const [row] = await (await getDb()).query<{ type: string; b64: string }>(`select type, encode(bytes, 'base64') as b64 from images where id = $1::uuid`, [id]);
  return row ? { type: row.type, bytes: Buffer.from(row.b64, 'base64') } : null;
}
