import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createBooking, getBooking, markTold, moveBooking, readInput, type BookingInput } from '@/lib/bookings';
import { merge } from '@/lib/content';
import { addDays, today } from '@/lib/dates';
import { embedded, getDb, setDb } from '@/lib/db';
import { notifyGuest } from '@/lib/notify';
import { simulate } from '@/lib/payments';
import { ROOMS } from '@/lib/site';
import { guestMessage, waNumber } from '@/lib/updates';

const input = (over = {}): BookingInput => { const r = readInput({ room: 'family', in: addDays(today(), 3), out: addDays(today(), 5), guests: 2, name: 'Alex Sample', phone: '0780000000', email: 'alex@guest.test', note: '', pickup: false, lang: 'en', pay: 'later', net: 'mtn', momo: '0780000000', ...over }, ROOMS); if ('errors' in r) throw new Error(r.errors.join()); return r.input; };
let sent: { to: string; subject: string; text: string; from: string }[];
const mail = (status = 200) => { sent = []; vi.stubGlobal('fetch', async (url: string, o: RequestInit) => { expect(url).toBe('https://api.resend.com/emails'); sent.push(JSON.parse(String(o.body))); return new Response('{}', { status }); }); };
beforeEach(async () => { setDb(await embedded()); vi.stubEnv('RESEND_API_KEY', 'key'); vi.stubEnv('EMAIL_FROM', 'stay@house.test'); vi.stubEnv('OWNER_EMAIL', 'owner@house.test'); vi.stubEnv('SITE_URL', 'https://house.test/'); mail(); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

test('a confirmed guest gets an email in their language, with a link', async () => {
  const { booking: b } = await createBooking(input({ lang: 'fr' }), 'simulated'); await moveBooking(b.id, 'confirmed'); await notifyGuest((await getBooking(b.id))!);
  expect(sent).toHaveLength(1); expect(sent[0]).toMatchObject({ to: 'alex@guest.test', from: 'stay@house.test' });
  expect(sent[0]!.text).toContain('Bonjour Alex Sample,'); expect(sent[0]!.text).toContain(`https://house.test/fr/booking/${b.id}`); expect(sent[0]!.text).toContain(b.ref);
  expect((await getBooking(b.id))!.told).toBe('confirmed:email');
});
test('a paid deposit tells the guest and the owner, once', async () => {
  const { booking: b } = await createBooking(input({ pay: 'now' }), 'simulated'); await simulate(b.id, true); await simulate(b.id, true);
  expect(sent.map(m => m.to).sort()).toEqual(['alex@guest.test', 'owner@house.test']); expect(sent.find(m => m.to.startsWith('alex'))!.text).toContain('Deposit paid: RWF 54,000');
});
test('a failed email breaks nothing and is not counted as told', async () => {
  mail(500); vi.spyOn(console, 'error').mockImplementation(() => {});
  const { booking: b } = await createBooking(input(), 'simulated'); await notifyGuest(b); expect(sent).toHaveLength(1); expect((await getBooking(b.id))!.told).toBeNull();
});
test('no email without keys, without an address, or to made-up addresses', async () => {
  const { booking: b } = await createBooking(input(), 'simulated');
  for (const x of [{ email: '' }, { email: 'alex@example.com' }, { email: 'a@b.example' }, { sample: true }, { status: 'held' as const }]) await notifyGuest({ ...b, ...x });
  vi.stubEnv('RESEND_API_KEY', ''); await notifyGuest(b); expect(sent).toEqual([]);
});
test('every status has the right words, and a link typed as a name is left out', async () => {
  const { booking: b } = await createBooking(input(), 'simulated'), c = merge({});
  for (const s of ['request', 'confirmed', 'paid', 'full', 'declined', 'cancelled', 'refund_due', 'refunded'] as const) for (const lang of ['en', 'fr'] as const) expect(guestMessage({ ...b, status: s, lang }, c)!.text).not.toMatch(/undefined|\{/);
  expect(guestMessage({ ...b, status: 'refund_due', paid: 54000 }, c)!.text).toContain('To be refunded: RWF 54,000'); expect(guestMessage({ ...b, status: 'cancelled' }, c)!.text).not.toContain('Due on arrival');
  for (const name of ['Win at https://bad.test', 'bad.test now']) expect(guestMessage({ ...b, name }, c)!.text).toMatch(/^Hello,\n/);
  expect(guestMessage({ ...b, name: 'J. Doe' }, c)!.text).toMatch(/^Hello J\. Doe,/);
  vi.stubEnv('SITE_URL', ''); vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', ''); expect(guestMessage(b, c)!.text).not.toContain('/booking/');
});
test('phone numbers become WhatsApp numbers', () => {
  expect(['+250 786 207 360', '0786207360', '786207360', '00250786207360', '250786207360', '+33 6 12 34 56 78', '12'].map(waNumber)).toEqual([...Array(5).fill('250786207360'), '33612345678', null]);
});
test('telling is only noted for the current status, and works without the new column', async () => {
  const { booking: b } = await createBooking(input(), 'simulated'); await markTold(b.id, 'confirmed', 'whatsapp'); expect((await getBooking(b.id))!.told).toBeNull();
  await markTold(b.id, 'request', 'whatsapp'); expect((await getBooking(b.id))!.told).toBe('request:whatsapp');
  await (await getDb()).query('alter table bookings drop column told'); vi.spyOn(console, 'error').mockImplementation(() => {}); await expect(markTold(b.id, 'request', 'email')).resolves.toBeUndefined();
});
