import type { Booking } from './bookings';
import { count, day, money } from './format';
import { room } from './site';

/** The note the owner gets about a booking. Also shown to the guest in the demo. */
export const ownerMessage = (b: Booking) => [
  b.status === 'paid' ? `✓ Deposit received · ${b.ref}` : b.status === 'refund_due' ? `! Paid too late, refund needed · ${b.ref}` : `New booking request · ${b.ref}`,
  `${b.name}, ${count(b.guests, 'guest', 'guests')}`,
  `${room(b.room_id)?.name.en}, ${day(b.check_in, 'en')} – ${day(b.check_out, 'en')}`,
  `Total: ${money(b.total, 'en')}`,
  b.paid ? `Deposit paid: ${money(b.paid, 'en')}` : '',
  b.pickup ? 'Airport pickup' : '',
  b.note ? `“${b.note}”` : '',
].filter(Boolean).join('\n');

/** Emails the owner through Resend when its key is set. A failed email never breaks a booking. */
export async function notifyOwner(b: Booking) {
  const { RESEND_API_KEY: key, OWNER_EMAIL: to, EMAIL_FROM: from } = process.env;
  if (!key || !to || !from) return;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(10_000), headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, reply_to: b.email, subject: ownerMessage(b).split('\n')[0], text: `${ownerMessage(b)}\n\n${b.phone}\n${b.email}` }),
    });
    if (!res.ok) console.error('Email to owner failed:', res.status);
  } catch (e) { console.error('Email to owner failed:', e); }
}
