import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, test } from 'vitest';
import { busiest, createBooking, freeFor, readInput, type BookingInput } from '@/lib/bookings';
import { FIELDS, PAGES, SWITCHES, bannerState, change, check, defaultOf, merge, readBanner, readSay, sayText, NOTHING, type Banner } from '@/lib/content';
import { addDays, today } from '@/lib/dates';
import { embedded, getDb, setDb } from '@/lib/db';
import { INFO, ROOMS, offered, roomPhotos } from '@/lib/site';
import * as store from '@/lib/store';
import { T } from '@/lib/text';
import { ERROR, THEMES, type Theme } from '@/lib/themes';
import { iconFor } from '@/components/icons';

const A = addDays(today(), 3), B = addDays(today(), 5);
const input = (over = {}): BookingInput => { const r = readInput({ room: 'family', in: A, out: B, guests: 2, name: 'Alex Sample', phone: '+250 780 000 000', email: 'alex@example.com', note: '', pickup: false, lang: 'en', pay: 'later', net: 'mtn', momo: '', ...over }, ROOMS); if ('errors' in r) throw new Error(r.errors.join()); return r.input; };

describe('rules', () => {
  test('every text can be edited, and the starting values pass their own checks', () => {
    const listed = Object.values(PAGES).flatMap(([, k]) => Object.keys(k));
    // Notices that only show on the demo or in MTN's test environment, and three lines no page uses.
    const demo = ['demo', 'owner', 'stock', 'revH', 'revP', 'locN', 'aboutN', 'placeholder', 'sample', 'noreal', 'sim', 'pin', 'ownerGets', 'seeOwner', 'test', 'ownerLogin', 'guest', 'h1', 'down'];
    expect(Object.keys(T.en).filter(k => !listed.includes(k)).sort()).toEqual(demo.sort());
    expect(FIELDS.filter(f => !('value' in check(f.path, defaultOf(f.path)))).map(f => f.path)).toEqual([]);
    expect(merge({}).text).toEqual(T); expect(merge({}).info).toEqual(INFO); expect(merge({}).rooms).toEqual(ROOMS);
  });
  test('changes sit on top of the defaults, and never change the defaults', () => {
    const c = merge({ 'room.family.price': 99000, 'text.rooms': { en: 'Our rooms', fr: 'Nos chambres' }, 'gone.from.code': 'x', 'room.deluxe.price': -5 });
    expect([c.rooms[2]!.price, c.text.fr.rooms, c.rooms[1]!.price]).toEqual([99000, 'Nos chambres', 65000]); expect(ROOMS[2]!.price).toBe(90000);
  });
  test('bad values are refused', () => {
    for (const [p, v] of [['room.family.price', '12.5'], ['room.family.price', '0'], ['room.family.price', '-1'], ['room.family.units', '51'], ['text.rooms', { en: 'Rooms', fr: ' ' }], ['info.email', 'x'], ['info.whatsapp', '12'], ['photo.hero.url', 'javascript:alert(1)'], ['photo.hero.src', 'https://example.com/a.jpg'], ['photo.hero.src', '/img/u/../../owner'], ['look.theme', 'toString'], ['__proto__', 'x']] as const) expect(check(p, v), `${p} ${JSON.stringify(v)}`).toHaveProperty('errors');
    const kept = FIELDS.find(f => f.keep.length)!; expect(check(kept.path, { en: 'nothing', fr: 'rien' })).toHaveProperty('errors');
    expect(check('info.whatsapp', '+250 788 123 456')).toEqual({ value: '250788123456' });
  });
  test('the large sentence survives editing', () => {
    for (const l of ['en', 'fr'] as const) expect(readSay(sayText(T[l].say))).toEqual(T[l].say);
    expect(readSay('a *b* [c](rooms) [d](https://x.y)')).toEqual([['a '], ['b', 'b'], [' '], ['c', 'rooms'], [' [d](https://x.y)']]);
  });
  test('changing one language marks the other, until it is changed or confirmed', () => {
    const fr = T.fr.rooms, one = change(NOTHING, { 'text.rooms': { en: 'Our rooms', fr } }); expect(one.stale).toEqual({ 'text.rooms': 'fr' });
    expect(change(one, { 'text.rooms': { en: 'Our rooms', fr } }).stale).toEqual({ 'text.rooms': 'fr' });
    expect(change(one, { 'text.rooms': { en: 'Our rooms', fr: 'Nos chambres' } }).stale).toEqual({}); expect(change(one, {}, ['text.rooms']).stale).toEqual({});
    expect(change(one, { 'text.rooms': { en: T.en.rooms, fr } })).toEqual(NOTHING);
  });
  test('hidden fields are empty for guests, and keep their words for the owner', () => {
    const values = { 'text.sub': { en: 'Mine', fr: 'Le mien' }, 'off.text.sub': 1, 'off.text.facts.1': 1, 'off.text.say': 1, 'off.info.phone': 1, 'off.room.deluxe': 1, 'off.room.family.size': 1, 'off.room.family.has': 1, 'off.photo.viewSmall': 1, 'off.part.map': 1 };
    const c = merge(values), mine = merge(values, true);
    expect([c.text.en.sub, c.text.fr.facts[1], c.text.en.facts[2], c.text.en.say, c.info.phone, c.rooms[2]!.size, c.rooms[2]!.has.en, c.photos.viewSmall, c.photos.view?.src]).toEqual(['', ['', ''], T.en.facts[2], [], '', 0, [], undefined, merge({}).photos.view!.src]);
    expect(offered(c.rooms).map(r => r.id)).toEqual(['standard', 'family']); expect(c.off).toContain('part.map');
    expect([mine.text.en.sub, mine.info.phone, mine.rooms[2]!.size, offered(mine.rooms).length]).toEqual(['Mine', INFO.phone, 32, 3]);
    expect(offered(merge(Object.fromEntries(ROOMS.map(r => [`off.room.${r.id}`, 1]))).rooms)).toHaveLength(3); expect(change({ values, stale: {} }, { 'off.text.sub': 0 }).values).not.toHaveProperty('off.text.sub');
    for (const k of SWITCHES) expect(() => merge({ [`off.${k}`]: 1 }), k).not.toThrow(); expect(check('off.text.sub', 'yes')).toHaveProperty('errors'); expect(check('off.room.family.price', 1)).toHaveProperty('errors');
  });
  test('the booking form only asks what the owner wants', () => {
    const body = { room: 'family', in: A, out: B, guests: 2, name: 'Alex', phone: '+250 780 000 000', email: '', note: 'Late', pickup: true, pay: 'later' }, ask = (off: string[], over = {}) => readInput({ ...body, ...over }, ROOMS, off);
    expect(ask([])).toEqual({ errors: ['email'] }); expect(ask(['ask.must'])).toHaveProperty('input'); expect(ask(['ask.must'], { email: 'x' })).toEqual({ errors: ['email'] });
    expect(ask(['ask.email', 'ask.note', 'ask.pickup'], { email: 'x' })).toMatchObject({ input: { email: '', note: '', pickup: false } }); expect(ask(['ask.email'], { phone: '' })).toEqual({ errors: ['phone'] });
    expect(readInput({ ...body, email: 'a@b.rw' }, ROOMS.map(r => ({ ...r, off: true })))).toEqual({ errors: ['room'] });
  });
  test('banner dates include both ends, in Kigali time', () => {
    const b = { from: '2027-01-02', to: '2027-01-05' };
    expect(['2027-01-01', '2027-01-02', '2027-01-05', '2027-01-06'].map(d => bannerState(b, d))).toEqual(['soon', 'on', 'on', 'over']); expect(bannerState({ from: '', to: '' })).toBe('on');
  });
  test('banners are checked', () => {
    const ok = { kind: 'strip', text: { en: 'Hi', fr: 'Salut' }, button: { en: 'Book', fr: 'Réserver' }, link: '/book' };
    expect(readBanner(ok)).toHaveProperty('banner');
    for (const bad of [{ link: 'javascript:alert(1)' }, { link: '//evil.example' }, { link: 'http://x.example' }, { text: { en: 'Hi', fr: '' } }, { from: A, to: addDays(A, -1) }, { from: '2027-02-30' }, { kind: 'large' }, { kind: 'large', title: { en: 'a', fr: 'b' }, photo: '/etc/passwd', alt: { en: 'a', fr: 'b' } }]) expect(readBanner({ ...ok, ...bad }), JSON.stringify(bad)).toHaveProperty('errors');
  });
  test('a room can get more photos, in order, and empty places are left out', () => {
    const up = (n: number) => `/img/u/00000000-0000-0000-0000-00000000000${n}`, srcs = (v = {}) => roomPhotos(merge(v).photos, 'family').map(p => p.src);
    expect(srcs()).toHaveLength(2); expect(Object.values(merge({}).photos).every(p => p.src)).toBe(true); expect(merge({}, true).photos.family3!.src).toBe('');
    expect(srcs({ 'photo.family5.src': up(5), 'photo.family3.src': up(3) }).slice(2)).toEqual([up(3), up(5)]); expect(srcs({ 'photo.family3.src': up(3), 'off.photo.family2': 1 })).toHaveLength(2);
    expect(check('photo.family3.src', '')).toEqual({ value: '' }); for (const p of ['photo.family.src', 'photo.family2.src']) expect(check(p, '')).toHaveProperty('errors'); expect(check('photo.family9.src', up(1))).toHaveProperty('errors');
  });
  test('everything a room or the house starts with has its icon, the same one in both languages', () => {
    for (const [en, fr] of [...ROOMS.map(r => [r.has.en, r.has.fr]), [T.en.fac, T.fr.fac]] as const) en.forEach((x, i) => { expect(iconFor(x), x).toBeTruthy(); expect(iconFor(fr[i]!), fr[i]).toBe(iconFor(x)); });
    expect(new Set(['Wi-Fi', 'Breakfast', 'Private bathroom', 'Desk', 'Balcony, garden view', 'Sleeps four', 'TV', 'Air conditioning', 'Hot shower'].map(iconFor)).size).toBe(9); expect(iconFor('Fresh flowers')).toBeNull(); expect(iconFor('Télévision')).toBe(iconFor('TV'));
  });
  test('only real photos are accepted', () => {
    expect(store.imageType(Buffer.from('<svg onload="x"/>'))).toBeNull(); expect(store.imageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
  });
  const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x! + 0.05) / (y! + 0.05); };
  test.each(Object.entries(THEMES) as [string, Theme][])('text is readable in %s, light and dark', (_, t) => {
    const low: string[] = [], need = (what: string, a: string, b: string, min = 1.5) => { if (ratio(a, b) < min) low.push(`${what} ${ratio(a, b).toFixed(2)}`); };
    ([['light', t.light, ERROR[0]], ['dark', t.dark, ERROR[1]]] as const).forEach(([m, s, err]) => {
      for (const k of ['bg', 'card', 's1', 's2', 's3'] as const) { need(`${m} ink on ${k}`, s.ink, s[k]); need(`${m} soft on ${k}`, s.soft, s[k]); }
      need(`${m} error on bg`, err, s.bg); need(`${m} error on card`, err, s.card); need(`${m} white on deep`, '#ffffff', s.deep); need(`${m} field edge`, s.field, s.card, 3);
    });
    need('link', t.light.deep, t.light.bg); need('white on button', '#ffffff', t.accent); need('white on hover', '#ffffff', t.accentDark); need('preview bar', t.dark.pit, t.glow);
    need('confirmed in the dark', t.light.ink, t.dark.field); need('white on a part-full night', '#ffffff', t.dark.mid);
    expect(low).toEqual([]);
  });
});

describe('saving', () => {
  beforeEach(async () => { setDb(await embedded()); });
  test('guests see a change only after publishing, and an old version can come back', async () => {
    expect(await store.saveDraft({ 'room.family.price': 95000 }, 0)).toBe('ok');
    expect([(await store.published()).rooms[2]!.price, (await store.drafted()).rooms[2]!.price]).toEqual([90000, 95000]);
    let d = await store.readDraft(); expect(d.changed).toEqual(['room.family.price']); expect(await store.publish(d.rev)).toBe('ok');
    expect((await store.published()).rooms[2]!.price).toBe(95000); expect((await store.readDraft()).changed).toEqual([]);
    await store.saveDraft({ 'room.family.price': 97000 }, (await store.readDraft()).rev); await store.publish((await store.readDraft()).rev);
    const [, first] = await store.versions(); await store.restore(first!.id, (await store.readDraft()).rev);
    expect((await store.published()).rooms[2]!.price).toBe(97000); d = await store.readDraft(); await store.publish(d.rev); expect((await store.published()).rooms[2]!.price).toBe(95000);
    await store.restore(0, (await store.readDraft()).rev); expect((await store.drafted()).rooms[2]!.price).toBe(90000);
    await store.discardDraft((await store.readDraft()).rev); expect((await store.drafted()).rooms[2]!.price).toBe(95000);
  });
  test('an old tab cannot overwrite newer work', async () => {
    await store.saveDraft({ 'info.area': 'One' }, 0); expect(await store.saveDraft({ 'info.area': 'Two' }, 0)).toBe('stale');
    const { rev } = await store.readDraft(); await store.saveDraft({ 'info.area': 'Three' }, rev);
    for (const r of [await store.saveDraft({ 'info.area': 'Four' }, rev), await store.publish(rev), await store.discardDraft(rev), await store.restore(0, rev)]) expect(r).toBe('stale');
    expect((await store.drafted()).info.area).toBe('Three'); expect((await store.published()).info.area).toBe(INFO.area);
  });
  test('banners are published one by one', async () => {
    const make = (over: Partial<Banner>) => { const r = readBanner({ kind: 'strip', text: { en: 'Hi', fr: 'Salut' }, link: '', ...over }); if ('errors' in r) throw new Error('bad banner'); return r.banner; };
    const id = (await store.saveBanner(null, make({})))!; expect((await store.activeBanners(false)).strip).toBeUndefined(); expect((await store.activeBanners(true)).strip?.text.en).toBe('Hi');
    await store.publishBanner(id); await store.saveBanner(id, make({ text: { en: 'New', fr: 'Neuf' } })); expect((await store.activeBanners(false)).strip?.text.en).toBe('Hi');
    const later = (await store.saveBanner(null, make({ from: A })))!; await store.publishBanner(later); expect((await store.activeBanners(false)).strip?.text.en).toBe('Hi');
    await store.hideBanner(id); expect((await store.activeBanners(false)).strip).toBeUndefined(); await store.deleteBanner(id); expect(await store.saveBanner(id, make({}))).toBeNull();
  });
  test('guests who give no email address do not count as one person', async () => {
    const pays = (i: number) => createBooking({ ...input({ in: addDays(today(), 3 + i), out: addDays(today(), 4 + i), phone: `+250 780 000 00${i}` }), email: '' }, 'simulated');
    for (let i = 0; i < 7; i++) expect((await pays(i)).booking.status).toBe('request');
  });
  test('photos come back exactly as sent', async () => {
    const bytes = Uint8Array.from([0xff, 0xd8, 0xff, ...Array.from({ length: 500 }, (_, i) => i % 256)]), r = await store.saveImage(bytes); if ('error' in r) throw new Error(r.error);
    const back = await store.getImage(r.src.split('/').pop()!); expect(back!.type).toBe('image/jpeg'); expect([...back!.bytes]).toEqual([...bytes]); expect(await store.getImage('x')).toBeNull();
    expect(await store.saveImage(Buffer.from('GIF89a'))).toHaveProperty('error');
  });
  test('bookings use the published price, and refuse one the guest did not see', async () => {
    await store.saveDraft({ 'room.family.price': 100000 }, 0); expect((await createBooking(input({ seen: 180000 }), 'simulated')).booking.total).toBe(180000);
    await store.publish(1);
    await expect(createBooking(input({ seen: 180000 }), 'simulated')).rejects.toMatchObject({ why: 'newPrice' }); expect((await createBooking(input({ seen: 200000 }), 'simulated')).booking.total).toBe(200000);
    const [old] = await (await getDb()).query<{ total: number }>('select total from bookings order by created_at limit 1'); expect(old!.total).toBe(180000);
  });
  test('fewer rooms than bookings: none free, and the owner can be warned', async () => {
    await createBooking(input({ room: 'deluxe', pay: 'now', momo: '0780000000' }), 'simulated'); await createBooking(input({ room: 'deluxe', pay: 'now', momo: '0780000000' }), 'simulated');
    await store.saveDraft({ 'room.deluxe.units': 1 }, 0); await store.publish(1); const { query } = await getDb();
    expect(await freeFor(query, (await store.published()).rooms[1]!, A, B)).toBe(0); expect(await busiest()).toEqual({ deluxe: { taken: 2, night: A } });
    await expect(createBooking(input({ room: 'deluxe', pay: 'now', momo: '0780000000' }), 'simulated')).rejects.toMatchObject({ why: 'gone' });
  });
});
test('a database made before the Website pages is upgraded, and keeps its bookings', async () => {
  const { mkdtemp, rm } = await import('node:fs/promises'), dir = await mkdtemp((await import('node:path')).join((await import('node:os')).tmpdir(), 'umusozi-'));
  const old = new PGlite(dir); await old.exec(await readFile('supabase/migrations/0001_init.sql', 'utf8')); await old.exec(`insert into login_attempts default values`); await old.close();
  const db = await embedded(dir); setDb(db);
  expect(await db.query('select 1 from login_attempts')).toHaveLength(1); expect((await store.readDraft()).rev).toBe(0); expect(await store.saveDraft({ 'info.area': 'X' }, 0)).toBe('ok');
  await rm(dir, { recursive: true, force: true }).catch(() => {});
}, 30_000); // starts two databases on disk
