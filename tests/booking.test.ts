import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { embedded, getDb, setDb } from '@/lib/db';
import { addDays, today } from '@/lib/dates';
import { availability, createBooking, getBooking, moveBooking, ownerData, readInput, releaseExpired, toggleNight, type BookingInput } from '@/lib/bookings';
import { dateProblem, momoNumber } from '@/lib/rules';
import { askForDeposit, bookingState, refresh, settle, simulate } from '@/lib/payments';
import { ROOMS } from '@/lib/site';
import { forgetToken } from '@/lib/momo';

const A = addDays(today(), 3), B = addDays(today(), 5);
const body = { room: 'family', in: A, out: B, guests: 2, name: 'Alex Sample', phone: '+250 780 000 000', email: 'alex@example.com', note: '', pickup: true, lang: 'en', pay: 'now', net: 'mtn', momo: '078 000 0000' };
const input = (over = {}): BookingInput => { const r = readInput({ ...body, ...over }, ROOMS); if ('errors' in r) throw new Error(r.errors.join()); return r.input; };
const q = async (sql: string, p: unknown[] = []) => (await getDb()).query<Record<string, any>>(sql, p);
const expire = (id: string) => q(`update bookings set hold_until = now() - interval '1 second' where id = $1`, [id]);

// Normally a fresh built-in database for each test. TEST_DATABASE_URL runs the same tests on a local Postgres, and empties it.
const local = process.env.TEST_DATABASE_URL;
if (local && !/@(localhost|127\.0\.0\.1)[:/]/.test(local)) throw new Error('TEST_DATABASE_URL must be on this computer: the tests delete everything in it.');
beforeEach(async () => {
  if (!local) return setDb(await embedded());
  vi.stubEnv('DATABASE_URL', local);
  await q('truncate bookings, blocked_nights, payments, login_attempts cascade');
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); forgetToken(); });

test('dates are checked', () => {
  expect(dateProblem(A, A)).toBe('bad'); expect(dateProblem('2026-02-30', '2026-03-02')).toBe('bad');
  expect(dateProblem(addDays(today(), -1), A)).toBe('past'); expect(dateProblem(A, addDays(A, 31))).toBe('long'); expect(dateProblem(A, B)).toBeNull();
});
test('mobile money numbers match their network', () => {
  expect(momoNumber('+250 780 000 000', 'mtn')).toBe('0780000000'); expect(momoNumber('0720000000', 'mtn')).toBeNull(); expect(momoNumber('0730000000', 'airtel')).toBe('0730000000');
});
test('bad input is refused, and a price from the browser is ignored', async () => {
  expect(readInput({ ...body, name: ' ', email: 'x', guests: 9, momo: '1' }, ROOMS)).toEqual({ errors: ['room', 'name', 'email', 'momo'] });
  expect(readInput(null, ROOMS)).toHaveProperty('errors');
  const { booking } = await createBooking(input({ total: 1, deposit: 1 }), 'simulated');
  expect([booking.total, booking.deposit, booking.check_in]).toEqual([180000, 54000, A]);
});
test('ten guests racing for the last room: one gets it', async () => {
  const r = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => createBooking(input({ phone: '07800000' + (10 + i), email: `g${i}@example.com` }), 'simulated')));
  expect(r.filter(x => x.status === 'fulfilled')).toHaveLength(1);
  expect((await availability(A, B)).family).toBe(0);
});
test('back-to-back stays do not clash', async () => {
  await createBooking(input(), 'simulated');
  expect((await availability(B, addDays(B, 2))).family).toBe(1); expect((await availability(addDays(A, -1), A)).family).toBe(1); expect((await availability(addDays(A, 1), addDays(B, 1))).family).toBe(0);
});
test('a request does not take the room until the owner confirms', async () => {
  const one = await createBooking(input({ pay: 'later' }), 'simulated'), two = await createBooking(input({ pay: 'later' }), 'simulated');
  expect((await availability(A, B)).family).toBe(1);
  expect(await moveBooking(one.booking.id, 'confirmed')).toBe('ok'); expect(await moveBooking(two.booking.id, 'confirmed')).toBe('gone');
  expect(await moveBooking(one.booking.id, 'refunded')).toBe('stale');
});
test('approve pays the deposit, decline frees the room', async () => {
  const a = await createBooking(input(), 'simulated'); await simulate(a.booking.id, false);
  expect((await getBooking(a.booking.id))!.status).toBe('released'); expect((await availability(A, B)).family).toBe(1);
  const b = await createBooking(input(), 'simulated'); await simulate(b.booking.id, true); await simulate(b.booking.id, true);
  expect(await getBooking(b.booking.id)).toMatchObject({ status: 'paid', paid: 54000 });
});
test('a hold runs out by itself, and cannot be approved afterwards', async () => {
  const { booking } = await createBooking(input(), 'simulated'); await expire(booking.id);
  expect((await availability(A, B)).family).toBe(1);
  await simulate(booking.id, true); expect((await getBooking(booking.id))!.status).toBe('released');
});
test('late money: keeps the room if free, otherwise asks for a refund', async () => {
  const a = await createBooking(input(), 'momo'); await expire(a.booking.id); await releaseExpired();
  await settle(a.paymentId!, { state: 'successful' }); expect((await getBooking(a.booking.id))!.status).toBe('paid');
  const x = { in: addDays(A, 10), out: addDays(B, 10) };
  const b = await createBooking(input(x), 'momo'); await expire(b.booking.id); await createBooking(input(x), 'simulated');
  await settle(b.paymentId!, { state: 'successful' }); expect(await getBooking(b.booking.id)).toMatchObject({ status: 'refund_due', paid: 54000 });
});
test('closed nights are not for sale, and the owner page counts are right', async () => {
  await toggleNight('family', A); expect((await availability(A, B)).family).toBe(0);
  const d = await ownerData(); expect(d.calendar[2]!.nights).toHaveLength(14); expect(d.calendar[2]!.nights[3]).toEqual({ night: A, free: 0, closed: true });
  const { booking } = await createBooking(input({ room: 'deluxe', pay: 'later' }), 'simulated'); expect((await ownerData()).stays).toHaveLength(0);
  await moveBooking(booking.id, 'confirmed'); expect((await ownerData()).stays.map(b => b.ref)).toEqual([booking.ref]);
  await toggleNight('family', A); expect((await availability(A, B)).family).toBe(1);
});
test('one contact cannot fill the house with requests', async () => {
  for (let i = 0; i < 5; i++) await createBooking(input({ pay: 'later' }), 'simulated');
  await expect(createBooking(input({ pay: 'later' }), 'simulated')).rejects.toThrow('busy');
});
test('a wrong booking key finds nothing', async () => { expect(await getBooking('nope')).toBeNull(); expect(await bookingState(crypto.randomUUID())).toBeNull(); });

const keys = () => { vi.stubEnv('MOMO_SUBSCRIPTION_KEY', 'k'); vi.stubEnv('MOMO_API_USER', 'u'); vi.stubEnv('MOMO_API_KEY', 's'); };
const mtn = (pay: number, status: string) => { const calls: [string, RequestInit][] = []; vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => { calls.push([url, init]);
  if (url.endsWith('/token/')) return Response.json({ access_token: 't', expires_in: 3600 });
  return init.method === 'POST' ? new Response(null, { status: pay }) : Response.json({ status }); }); return calls; };
test('MTN: sends the right request and believes only its own status check', async () => {
  keys(); const calls = mtn(202, 'PENDING'), { booking, paymentId } = await createBooking(input(), 'momo');
  await askForDeposit(booking, paymentId!, '0780000000');
  const [url, init] = calls[1]!; expect(url).toBe('https://sandbox.momodeveloper.mtn.co.rw/collection/v1_0/requesttopay');
  expect(init.headers).toMatchObject({ Authorization: 'Bearer t', 'X-Reference-Id': paymentId, 'X-Target-Environment': 'sandbox', 'Ocp-Apim-Subscription-Key': 'k' });
  expect(JSON.parse(init.body as string)).toMatchObject({ amount: '54000', currency: 'EUR', externalId: booking.ref, payer: { partyIdType: 'MSISDN', partyId: '250780000000' } });
  await refresh(paymentId!); expect((await getBooking(booking.id))!.status).toBe('held');
  await simulate(booking.id, true); expect((await getBooking(booking.id))!.status).toBe('held');
  mtn(202, 'SUCCESSFUL'); expect((await bookingState(booking.id))!.booking.status).toBe('paid');
});
test('MTN: a refusal frees the room, a timeout does not', async () => {
  keys(); mtn(400, ''); const a = await createBooking(input(), 'momo'); await askForDeposit(a.booking, a.paymentId!, '0780000000'); expect((await getBooking(a.booking.id))!.status).toBe('released');
  mtn(503, ''); const b = await createBooking(input(), 'momo'); await askForDeposit(b.booking, b.paymentId!, '0780000000'); expect((await getBooking(b.booking.id))!.status).toBe('held');
});
