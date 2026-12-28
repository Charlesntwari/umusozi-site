// What a guest is told when their booking changes. The booking page, the emails and the WhatsApp button all use these words.
import type { Booking, Status } from './bookings';
import type { Content } from './content';
import { nightCount } from './dates';
import { count, day, money, party, roomName } from './format';
import { SITE } from './site';
import type { Text } from './text';

export type Told = Exclude<Status, 'held' | 'released'>;
export const SAYS: Record<Told, (t: Text) => [title: string, text: string]> = {
  request: t => [t.okReq, t.okReqP], confirmed: t => [t.confirmedH, t.confirmedP], paid: t => [t.okPaid, t.okPaidP], full: t => [t.fullH, t.fullP],
  declined: t => [t.declinedH, t.declinedP], cancelled: t => [t.cancelledH, t.cancelledP], refund_due: t => [t.refundH, t.refundP], refunded: t => [t.refundedH, t.refundedP],
};

/** The site's own address, for links in messages. Never taken from a request, because a visitor can fake that. */
export function siteUrl(): string | null {
  const url = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  return url ? url.replace(/\/+$/, '') : null;
}

/** The update for a booking as it is now. Null while a payment is still open: the guest is looking at the page then. */
export function guestMessage(b: Booking, c: Content): { subject: string; text: string } | null {
  if (b.status === 'held' || b.status === 'released') return null;
  const t = c.text[b.lang], l = b.lang, [title, text] = SAYS[b.status](t), url = siteUrl(), going = ['request', 'confirmed', 'paid'].includes(b.status);
  // Anyone can type a name and someone else's email address, so a "name" with a web address in it is left out.
  const name = b.name.length <= 60 && !/[/:@]|\.\w/.test(b.name) ? b.name : '';
  return { subject: `${title} · ${b.ref}`, text: [
    `${t.hi}${name && ` ${name}`},`, '', title, text, '',
    `${t.ref}: ${b.ref}`,
    `${roomName(c.rooms.find(r => r.id === b.room_id)?.name[l] ?? b.room_id, b.rooms)}, ${count(nightCount(b.check_in, b.check_out), t.night, t.nights)}`,
    party(b, t),
    `${t.in}: ${day(b.check_in, l)}`, `${t.out}: ${day(b.check_out, l)}`,
    `${t.total}: ${money(b.total, l)}`,
    ...(going && b.paid ? [`${t.dep}: ${money(b.paid, l)}`] : []), ...(going ? [`${t.due}: ${money(b.total - b.paid, l)}`] : []),
    ...(b.status === 'refund_due' ? [`${t.owed}: ${money(b.paid, l)}`] : []),
    ...(url ? ['', `${t.seeB}: ${url}/${l}/booking/${b.id}`] : []),
    '', c.info.name, ...(c.info.whatsapp ? [`WhatsApp: +${c.info.whatsapp}`] : []), ...(SITE.demo ? ['', t.demo] : []),
  ].join('\n').replace(/\u00a0/g, ' ') };
}

/** The guest's number as WhatsApp wants it: digits with the country code. Numbers without one are taken as Rwandan. */
export function waNumber(raw: string): string | null {
  const d = raw.replace(/\D/g, ''), n = d.startsWith('00') ? d.slice(2) : /^07\d{8}$/.test(d) ? '250' + d.slice(1) : /^7\d{8}$/.test(d) && !raw.trim().startsWith('+') ? '250' + d : d;
  return /^[1-9]\d{8,14}$/.test(n) ? n : null;
}
