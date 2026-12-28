import { getDb } from './db';
import { freeFor, getBooking, lockRoom, releaseExpired, roomNow, type Booking } from './bookings';
import { MomoRejected, checkPayment, momoIsTest, momoReady, requestToPay, type Outcome } from './momo';
import { notifyGuest, notifyOwner } from './notify';
import type { PayMode } from './rules';
import { SITE } from './site';

export const payMode = (): PayMode => (momoReady() ? (momoIsTest() ? 'test' : 'live') : SITE.demo ? 'simulated' : 'off');
export const provider = () => (momoReady() ? 'momo' : 'simulated');
interface Payment { id: string; booking_id: string; provider: string; phone: string; amount: number; status: 'pending' | 'successful' | 'failed' }

export async function askForDeposit(booking: Booking, paymentId: string, phone: string) {
  if (!momoReady()) return;
  try { await requestToPay({ id: paymentId, amount: booking.deposit, phone, ref: booking.ref }); }
  catch (e) {
    console.error('Payment request:', e);
    if (e instanceof MomoRejected) await settle(paymentId, { state: 'failed', reason: e.message });
  }
}

/** Records how a payment ended. Safe to call twice, and safe if the money arrives after the hold ran out. */
export async function settle(paymentId: string, outcome: Outcome): Promise<void> {
  if (outcome.state === 'pending') return;
  const { tx, query } = await getDb();
  const [about] = await query<{ room_id: string }>('select b.room_id from payments p join bookings b on b.id = p.booking_id where p.id = $1', [paymentId]);
  if (!about) return;
  const offered = await roomNow(about.room_id);
  const paidFor = await tx(async q => {
    const [p] = await q<Payment>('select * from payments where id = $1 for update', [paymentId]);
    if (!p || p.status !== 'pending') return null;
    await q('update payments set status = $2::payment_status, reason = $3, settled_at = now() where id = $1', [p.id, outcome.state, outcome.reason ?? null]);
    const [found] = await q<Booking>('select * from bookings where id = $1', [p.booking_id]);
    await lockRoom(q, found!.room_id);
    const [b] = await q<Booking>('select * from bookings where id = $1 for update', [p.booking_id]);
    if (outcome.state === 'failed') {
      await q(`update bookings set status = 'released' where id = $1 and status = 'held'`, [p.booking_id]);
      return null;
    }
    const open = b!.status === 'held' || b!.status === 'released';
    const room = open && (await freeFor(q, offered, b!.check_in, b!.check_out, b!.id)) >= b!.rooms;
    await q('update bookings set status = $2::booking_status, paid = paid + $3::int where id = $1', [b!.id, room ? 'paid' : 'refund_due', p.amount]);
    return b!.id;
  });
  if (!paidFor) return;
  const b = (await getBooking(paidFor))!;
  await Promise.all([notifyOwner(b), notifyGuest(b)]);
}

/** Asks MTN about one payment. Used by the guest's waiting page and by MTN's callback. */
export async function refresh(paymentId: string) {
  if (!momoReady()) return;
  try { await settle(paymentId, await checkPayment(paymentId)); } catch (e) { console.error('Payment check:', e); }
}

/** MTN's callback names the booking, not our payment id. It is only a hint to go and ask MTN. */
export async function refreshByRef(ref: string) {
  const { query } = await getDb();
  const open = await query<Payment>(`select p.* from payments p join bookings b on b.id = p.booking_id where b.ref = $1 and p.status = 'pending' and p.provider = 'momo'`, [ref]);
  for (const p of open) await refresh(p.id);
}

export async function bookingState(id: string): Promise<{ booking: Booking; payment: Payment | null } | null> {
  if (!(await getBooking(id))) return null;
  const { query } = await getDb();
  const latest = async () => (await query<Payment>('select * from payments where booking_id = $1 order by created_at desc limit 1', [id]))[0] ?? null;
  const p = await latest();
  if (p?.status === 'pending' && p.provider === 'momo') await refresh(p.id);
  await releaseExpired();
  return { booking: (await getBooking(id))!, payment: await latest() };
}

/** Catches payments whose guest closed the page and whose callback never came. Runs when the owner's page opens. */
export async function refreshOpen() {
  if (momoReady()) {
    const { query } = await getDb();
    const open = await query<Payment>(`select * from payments where status = 'pending' and provider = 'momo' and created_at > now() - interval '2 days' order by created_at desc limit 10`);
    await Promise.all(open.map(p => refresh(p.id)));
  }
  await releaseExpired();
}

/** The pretend phone's Approve and Decline buttons. Refuses any payment that isn't a simulated one. */
export async function simulate(bookingId: string, ok: boolean) {
  const state = await bookingState(bookingId);
  if (payMode() !== 'simulated' || state?.booking.status !== 'held' || state.payment?.provider !== 'simulated') return;
  await settle(state.payment.id, { state: ok ? 'successful' : 'failed' });
}
