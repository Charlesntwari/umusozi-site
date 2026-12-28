import { getDb, type Query } from './db';
import { addDays, isDate, nightCount, today } from './dates';
import { contactProblems, dateProblem, momoNumber, partyFits, type Field, type Network } from './rules';
import { SITE, isLang, type Lang, type Room } from './site';
import { published } from './store';

export type Status = 'request' | 'held' | 'confirmed' | 'paid' | 'full' | 'released' | 'declined' | 'cancelled' | 'refund_due' | 'refunded';
export interface Booking {
  id: string; ref: string; room_id: string; check_in: string; check_out: string; guests: number; children: number; rooms: number;
  name: string; phone: string; email: string; note: string; pickup: boolean; lang: Lang;
  total: number; deposit: number; paid: number; status: Status; hold_until: Date | null; sample: boolean; created_at: Date;
  told?: string | null; // the last update the guest got, such as 'confirmed:email'
}
export interface BookingInput {
  room: string; in: string; out: string; guests: number; children: number; rooms: number; name: string; phone: string; email: string; note: string;
  pickup: boolean; lang: Lang; pay: 'now' | 'later'; net: Network; momo: string;
  seen: number | null; // the total the guest was shown
}
const isKey = (id: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

/** A booking that uses up a room: agreed, paid for, or being paid for right now. */
const TAKES = `(b.status in ('confirmed', 'paid', 'full') or (b.status = 'held' and b.hold_until > now()))`;

/** Everyone who changes a room type's bookings waits for this lock, so two guests can't get the last room. */
export const lockRoom = (q: Query, id: string) => q('select pg_advisory_xact_lock(hashtext($1))', ['room:' + id]);

export interface Night { night: string; free: number; closed: boolean }
export async function freeNights(q: Query, { id, units }: Pick<Room, 'id' | 'units'>, from: string, to: string, except: string | null = null): Promise<Night[]> {
  const rows = await q<{ night: string; taken: number; closed: boolean }>(
    `select to_char(n, 'YYYY-MM-DD') as night, coalesce(sum(b.rooms), 0)::int as taken, count(x.night) > 0 as closed
       from generate_series($2::date::timestamp, $3::date::timestamp - interval '1 day', interval '1 day') n
       left join bookings b on b.room_id = $1 and ${TAKES} and b.check_in <= n and n < b.check_out and b.id is distinct from $4::uuid
       left join blocked_nights x on x.room_id = $1 and x.night = n::date
      group by n order by n`, [id, from, to, except]);
  return rows.map(r => ({ night: r.night, closed: r.closed, free: r.closed ? 0 : Math.max(0, units - r.taken) }));
}
export const freeFor = async (q: Query, room: Pick<Room, 'id' | 'units'>, from: string, to: string, except: string | null = null) =>
  Math.min(...(await freeNights(q, room, from, to, except)).map(n => n.free));

/** The room as published. Read before a transaction starts. A room that is no longer offered has none free. */
export const roomNow = async (id: string) => (await published()).rooms.find(r => r.id === id) ?? { id, units: 0, price: 0 };

export async function availability(from: string, to: string): Promise<Record<string, number>> {
  const { query } = await getDb(), { rooms } = await published();
  return Object.fromEntries(await Promise.all(rooms.map(async r => [r.id, await freeFor(query, r, from, to)] as const)));
}

/** Checks everything the browser sends. Prices never come from the browser. */
export function readInput(body: unknown, rooms: Room[], off: string[] = []): { input: BookingInput } | { errors: Field[] } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const text = (k: string, max: number) => (typeof b[k] === 'string' ? (b[k] as string).trim().slice(0, max) : '');
  const net: Network = b.net === 'airtel' ? 'airtel' : 'mtn';
  const input: BookingInput = {
    room: text('room', 40), in: text('in', 10), out: text('out', 10), guests: Number(b.guests), children: Number(b.children ?? 0), rooms: Number(b.rooms ?? 1), name: text('name', 120), phone: text('phone', 40),
    email: off.includes('ask.email') ? '' : text('email', 200), note: off.includes('ask.note') ? '' : text('note', 1000), pickup: b.pickup === true && !off.includes('ask.pickup'), lang: isLang(String(b.lang)) ? (b.lang as Lang) : 'en',
    pay: b.pay === 'now' ? 'now' : 'later', net, momo: momoNumber(text('momo', 30), net) ?? '',
    seen: typeof b.seen === 'number' ? b.seen : null,
  };
  const r = rooms.find(x => x.id === input.room), errors: Field[] = [];
  if (dateProblem(input.in, input.out)) errors.push('dates');
  if (!r || r.off || !partyFits(input, r.max)) errors.push('room');
  errors.push(...contactProblems(input, off));
  if (input.pay === 'now' && !input.momo) errors.push('momo');
  return errors.length ? { errors } : { input };
}

export class Refused extends Error { constructor(public why: 'gone' | 'busy' | 'newPrice') { super(why); } }

/** Saves a request, or holds the room and records the deposit that is about to be asked for. */
export async function createBooking(input: BookingInput, provider: string): Promise<{ booking: Booking; paymentId: string | null }> {
  const { tx } = await getDb(), room = await roomNow(input.room);
  const total = room.price * nightCount(input.in, input.out) * input.rooms, deposit = Math.round(total * SITE.depositRate), now = input.pay === 'now';
  // The owner published a new price while this guest was typing: show it to them first.
  if (input.seen !== null && input.seen !== total) throw new Refused('newPrice');
  return tx(async q => {
    await lockRoom(q, input.room);
    const [recent] = await q<{ n: number }>(
      `select count(*)::int as n from bookings where (phone = $1 or (email = $2 and email <> '')) and status in ('held', 'request') and created_at > now() - interval '1 hour'`, [input.phone, input.email]);
    if ((recent?.n ?? 0) >= 5) throw new Refused('busy');
    if ((await freeFor(q, room, input.in, input.out)) < input.rooms) throw new Refused('gone');
    const [booking] = await q<Booking>(
      `insert into bookings (room_id, check_in, check_out, guests, name, phone, email, note, pickup, lang, total, deposit, status, hold_until, children, rooms)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::booking_status, case when $14::int > 0 then now() + make_interval(mins => $14::int) end, $15, $16) returning *`,
      [input.room, input.in, input.out, input.guests, input.name, input.phone, input.email, input.note, input.pickup, input.lang, total, deposit, now ? 'held' : 'request', now ? SITE.holdMinutes : 0, input.children, input.rooms]);
    if (!now) return { booking: booking!, paymentId: null };
    const [p] = await q<{ id: string }>('insert into payments (booking_id, provider, phone, amount) values ($1,$2,$3,$4) returning id', [booking!.id, provider, input.momo, deposit]);
    return { booking: booking!, paymentId: p!.id };
  });
}

export async function getBooking(id: string): Promise<Booking | null> {
  if (!isKey(id)) return null;
  const { query } = await getDb();
  return (await query<Booking>('select * from bookings where id = $1', [id]))[0] ?? null;
}

/** Holds that ran out stop blocking the room by themselves. This only tidies their label. */
export async function releaseExpired() {
  const { query } = await getDb();
  await query(`update bookings set status = 'released' where status = 'held' and hold_until <= now()`);
}

// ---- Owner's page ----
/** Remembers that the guest was told about this status. A database without 0003_updates.sql can't, and that must not break anything. */
export async function markTold(id: string, status: Status, how: 'email' | 'whatsapp') {
  if (!isKey(id)) return;
  try { await (await getDb()).query('update bookings set told = $2 where id = $1 and status::text = $3', [id, `${status}:${how}`, status]); }
  catch (e) { if ((e as { code?: string }).code !== '42703') throw e; console.error('Run supabase/migrations/0003_updates.sql, or restart the site if it uses the built-in database.'); }
}
export const MOVES: Partial<Record<Status, Status[]>> = {
  request: ['confirmed', 'declined'],
  confirmed: ['full', 'cancelled'],
  paid: ['full', 'refund_due'],
  refund_due: ['refunded'],
};
export async function moveBooking(id: string, to: Status): Promise<'ok' | 'gone' | 'stale'> {
  const { tx } = await getDb(), b = await getBooking(id);
  if (!b) return 'stale';
  const room = await roomNow(b.room_id);
  return tx(async q => {
    await lockRoom(q, b.room_id);
    const [now] = await q<Booking>('select * from bookings where id = $1 for update', [id]);
    if (!now || !MOVES[now.status]?.includes(to)) return 'stale';
    if (to === 'confirmed' && (await freeFor(q, room, now.check_in, now.check_out, id)) < now.rooms) return 'gone';
    const paid = to === 'full' ? now.total : to === 'refunded' ? 0 : now.paid;
    await q('update bookings set status = $2::booking_status, paid = $3 where id = $1', [id, to, paid]);
    return 'ok';
  });
}
export async function toggleNight(roomId: string, night: string) {
  if (!(await published()).rooms.some(r => r.id === roomId) || !isDate(night)) return;
  const { tx } = await getDb();
  await tx(async q => {
    await lockRoom(q, roomId);
    const gone = await q('delete from blocked_nights where room_id = $1 and night = $2 returning night', [roomId, night]);
    if (!gone.length) await q('insert into blocked_nights values ($1, $2)', [roomId, night]);
  });
}
export async function ownerData(days = 14) {
  const { query } = await getDb(), from = today(), to = addDays(from, days), { rooms } = await published();
  const [bookings, stays, calendar] = await Promise.all([
    query<Booking>('select * from bookings order by created_at desc limit 200'),
    // Everyone in the house during these nights, and whoever leaves today.
    query<Booking>(`select b.* from bookings b where ${TAKES} and b.check_out >= $1::date and b.check_in < $2::date order by b.check_in, b.created_at`, [from, to]),
    Promise.all(rooms.map(async r => ({ room: r, nights: await freeNights(query, r, from, to) }))),
  ]);
  const [n] = await query<{ requests: number; tonight: number; arriving: number }>(
    `select count(*) filter (where b.status = 'request')::int as requests,
            coalesce(sum(b.rooms) filter (where ${TAKES} and b.check_in <= $1::date and $1::date < b.check_out), 0)::int as tonight,
            count(*) filter (where b.status in ('confirmed', 'paid', 'full') and b.check_in = $1::date)::int as arriving from bookings b`, [from]);
  return { bookings, stays, calendar, counts: n! };
}
/** The busiest coming night of each room type, to warn when the owner lowers the number of rooms. */
export async function busiest(): Promise<Record<string, { taken: number; night: string }>> {
  const { query } = await getDb();
  const rows = await query<{ room_id: string; night: string; taken: number }>(
    `select distinct on (b.room_id) b.room_id, to_char(n, 'YYYY-MM-DD') as night, sum(b.rooms)::int as taken
       from bookings b, generate_series(greatest(b.check_in, $1::date)::timestamp, b.check_out::timestamp - interval '1 day', interval '1 day') n
      where ${TAKES} group by b.room_id, n order by b.room_id, sum(b.rooms) desc, n`, [today()]);
  return Object.fromEntries(rows.map(r => [r.room_id, { taken: r.taken, night: r.night }]));
}
