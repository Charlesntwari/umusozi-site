import { markTold, type Booking } from './bookings';
import { day, money, party, roomName } from './format';
import type { Room } from './site';
import { published } from './store';
import { T } from './text';
import { guestMessage } from './updates';

/** The note the owner gets about a booking. Also shown to the guest in the demo. */
export const ownerMessage = (b: Booking, rooms: Room[]) => [
  b.status === 'paid' ? `✓ Deposit received · ${b.ref}` : b.status === 'refund_due' ? `! Paid too late, refund needed · ${b.ref}` : `New booking request · ${b.ref}`,
  `${b.name}, ${party(b, T.en)}`,
  `${roomName(rooms.find(r => r.id === b.room_id)?.name.en ?? b.room_id, b.rooms)}, ${day(b.check_in, 'en')} – ${day(b.check_out, 'en')}`,
  `Total: ${money(b.total, 'en')}`,
  b.paid ? `Deposit paid: ${money(b.paid, 'en')}` : '',
  b.pickup ? 'Airport pickup' : '',
  b.note ? `“${b.note}”` : '',
].filter(Boolean).join('\n');

/** Sends one email through Resend, when its keys are set. A failed email never breaks a booking. */
async function send(mail: { to: string; subject: string; text: string; reply_to?: string }): Promise<boolean> {
  const { RESEND_API_KEY: key, EMAIL_FROM: from } = process.env;
  if (!key || !from) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(10_000), headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, ...mail }),
    });
    if (!res.ok) console.error('Email failed:', res.status);
    return res.ok;
  } catch (e) { console.error('Email failed:', e); return false; }
}
export async function notifyOwner(b: Booking) {
  const to = process.env.OWNER_EMAIL;
  if (!to) return;
  const message = ownerMessage(b, (await published()).rooms);
  await send({ to, ...(b.email && { reply_to: b.email }), subject: message.split('\n')[0]!, text: `${message}\n\n${b.phone}${b.email && `\n${b.email}`}` });
}

/** Addresses kept for examples, which never receive mail. */
const made = (email: string) => /[@.]example(\.(com|net|org))?$/i.test(email);
/** Emails the guest what has just changed, in the language they booked in. */
export async function notifyGuest(b: Booking) {
  if (b.sample || !b.email || made(b.email)) return;
  const c = await published(), message = guestMessage(b, c);
  if (message && (await send({ to: b.email, ...(!made(c.info.email) && c.info.email && { reply_to: c.info.email }), ...message }))) await markTold(b.id, b.status, 'email');
}
