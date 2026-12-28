import { SITE, type Lang } from './site';
export const money = (n: number, l: Lang) => SITE.currency + '\u00a0' + n.toLocaleString(l === 'fr' ? 'fr-FR' : 'en-US');
export const day = (d: string, l: Lang, o: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(d + 'T00:00:00Z').toLocaleDateString(l === 'fr' ? 'fr-FR' : 'en-GB', { ...o, timeZone: 'UTC' });
export const count = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
/** "3 guests, of which 1 child under 12", written short. */
export const party = (b: { guests: number; children: number }, t: { guest1: string; guestN: string; child1: string; childN: string }) => count(b.guests, t.guest1, t.guestN) + (b.children ? ` (${count(b.children, t.child1, t.childN)})` : '');
/** The kind of room, with the number in front when there is more than one. */
export const roomName = (name: string, rooms: number) => (rooms > 1 ? `${rooms} × ${name}` : name);
