import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { availability, busiest, createBooking, getBooking, moveBooking, ownerData, readInput, releaseExpired, type BookingInput } from '@/lib/bookings';
import { merge } from '@/lib/content';
import { addDays, today } from '@/lib/dates';
import { embedded, getDb, setDb } from '@/lib/db';
import { ownerMessage } from '@/lib/notify';
import { settle } from '@/lib/payments';
import { fewestRooms, mostGuests, mostRooms, partyFits } from '@/lib/rules';
import { ROOMS } from '@/lib/site';
import { guestMessage } from '@/lib/updates';

const A = addDays(today(), 3), B = addDays(today(), 5);
const body = { room: 'standard', in: A, out: B, guests: 4, children: 1, rooms: 2, name: 'Alex', phone: '0780000000', email: 'alex@guest.test', pay: 'later', net: 'mtn', momo: '0780000000', lang: 'en' };
const read = (over = {}) => readInput({ ...body, ...over }, ROOMS), input = (over = {}): BookingInput => { const r = read(over); if ('errors' in r) throw new Error(r.errors.join()); return r.input; };

test('the steppers stop at what the house can hold, and add a room when needed', () => {
  expect([mostRooms(ROOMS), mostGuests(ROOMS)]).toEqual([3, 6]); expect([1, 2, 3, 4, 5, 6].map(n => fewestRooms(ROOMS, n))).toEqual([1, 1, 1, 1, 3, 3]);
  expect([mostRooms([{ units: 0, max: 2 }]), mostGuests([{ units: 0, max: 2 }]), mostRooms([{ units: 50, max: 10 }]), mostGuests([{ units: 50, max: 10 }])]).toEqual([1, 1, 10, 40]);
});
test('impossible numbers are refused, and older forms still work', () => {
  for (const x of [{ rooms: 1 }, { rooms: 0 }, { rooms: 11 }, { rooms: 1.5 }, { rooms: 'x' }, { children: 4 }, { children: -1 }, { children: 0.5 }, { guests: 0 }]) expect(read(x), JSON.stringify(x)).toEqual({ errors: ['room'] });
  expect(partyFits({ guests: 41, children: 0, rooms: 10 }, 10)).toBe(false);
  expect(read({ guests: 2, children: undefined, rooms: undefined })).toMatchObject({ input: { guests: 2, children: 0, rooms: 1 } });
});
describe('in the database', () => {
  let ready: Awaited<ReturnType<typeof embedded>>;
  beforeAll(async () => { ready = await embedded(); }, 60_000);
  beforeEach(async () => { setDb(ready); await ready.query('truncate bookings, blocked_nights, payments cascade'); });

  test('two rooms cost twice as much and take two rooms', async () => {
    const { booking: b } = await createBooking(input({ seen: 180000 }), 'simulated'); expect(b).toMatchObject({ total: 180000, deposit: 54000, rooms: 2, children: 1, guests: 4 });
    await expect(createBooking(input({ seen: 90000 }), 'simulated')).rejects.toThrow('newPrice');
    expect((await availability(A, B)).standard).toBe(3); expect(await moveBooking(b.id, 'confirmed')).toBe('ok'); expect((await availability(A, B)).standard).toBe(1);
    await expect(createBooking(input(), 'simulated')).rejects.toThrow('gone'); expect((await createBooking(input({ rooms: 1, guests: 2 }), 'simulated')).booking.rooms).toBe(1);
    expect(await busiest()).toEqual({ standard: { taken: 2, night: A } });
  });
  test('confirming needs enough free rooms', async () => {
    const one = await createBooking(input(), 'simulated'), two = await createBooking(input(), 'simulated');
    expect(await moveBooking(one.booking.id, 'confirmed')).toBe('ok'); expect(await moveBooking(two.booking.id, 'confirmed')).toBe('gone');
  });
  test('guests racing for the last rooms never get more than there are', async () => {
    const r = await Promise.allSettled(Array.from({ length: 6 }, (_, i) => createBooking(input({ pay: 'now', phone: `078000001${i}`, email: `g${i}@guest.test` }), 'simulated')));
    expect(r.filter(x => x.status === 'fulfilled')).toHaveLength(1); expect((await availability(A, B)).standard).toBe(1);
  });
  test('late money needs all its rooms, otherwise a refund', async () => {
    const a = await createBooking(input({ pay: 'now' }), 'momo'); await (await getDb()).query(`update bookings set hold_until = now() - interval '1 second'`); await releaseExpired();
    const c = await createBooking(input(), 'simulated'); await moveBooking(c.booking.id, 'confirmed');
    await settle(a.paymentId!, { state: 'successful' }); expect((await getBooking(a.booking.id))!.status).toBe('refund_due');
  });
  test('tonight counts rooms, and messages say rooms and children', async () => {
    const { booking: b } = await createBooking(input({ in: today(), out: addDays(today(), 1) }), 'simulated'); await moveBooking(b.id, 'confirmed'); expect((await ownerData()).counts.tonight).toBe(2);
    const c = merge({}); expect(ownerMessage(b, c.rooms)).toContain('4 guests (1 child under 12)\n2 × Standard Room'); expect(guestMessage({ ...b, lang: 'fr' }, c)!.text).toContain('2 × Chambre Standard, 1 nuit\n4 voyageurs (1 enfant de moins de 12 ans)');
    expect(ownerMessage({ ...b, rooms: 1, children: 0 }, c.rooms)).toContain('4 guests\nStandard Room');
  });
});
