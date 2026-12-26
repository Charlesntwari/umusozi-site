import type { Booking } from './bookings';
import { count, day, money } from './format';
import type { Room } from './site';
import { published } from './store';

/** The note the owner gets about a booking. Also shown to the guest in the demo. */
export const ownerMessage = (b: Booking, rooms: Room[]) => [
  b.status === 'paid' ? `✓ Deposit received · ${b.ref}` : b.status === 'refund_due' ? `! Paid too late, refund needed · ${b.ref}` : `New booking request · ${b.ref}`,
  `${b.name}, ${count(b.guests, 'guest', 'guests')}`,
  `${rooms.find(r => r.id === b.room_id)?.name.en ?? b.room_id}, ${day(b.check_in, 'en')} – ${day(b.check_out, 'en')}`,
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
    const message = ownerMessage(b, (await published()).rooms);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(10_000), headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, reply_to: b.email, subject: message.split('\n')[0], text: `${message}\n\n${b.phone}\n${b.email}` }),
    });
    if (!res.ok) console.error('Email to owner failed:', res.status);
  } catch (e) { console.error('Email to owner failed:', e); }
}
