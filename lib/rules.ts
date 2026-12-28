// Checks shared by the browser and the server. No database code here.
import { addDays, isDate, nightCount, today } from './dates';

export type Network = 'mtn' | 'airtel';
export type DateProblem = 'bad' | 'past' | 'long';
export type Field = 'name' | 'phone' | 'email' | 'momo' | 'dates' | 'room';
/** How deposits work here. test: MTN's test environment. off: guests can only send requests. */
export type PayMode = 'simulated' | 'test' | 'live' | 'off';
/** guests is everyone, children under 12 included. rooms are all of one kind. */
export interface Stay { in: string; out: string; guests: number; children: number; rooms: number }
export const usualStay = (): Stay => ({ in: addDays(today(), 3), out: addDays(today(), 5), guests: 2, children: 0, rooms: 1 });
export const MAX_NIGHTS = 30;
// What one booking can ask for. The database has the same limits.
const MAX_ROOMS = 10, MAX_GUESTS = 40;
type Size = { units: number; max: number };
const most = (r: Size) => Math.min(r.units, MAX_ROOMS);
export const mostRooms = (rooms: Size[]) => Math.max(1, ...rooms.map(most));
export const mostGuests = (rooms: Size[]) => Math.min(MAX_GUESTS, Math.max(1, ...rooms.map(r => most(r) * r.max)));
/** The fewest rooms of one kind that hold this many guests. */
export const fewestRooms = (rooms: Size[], guests: number) => Math.min(mostRooms(rooms), ...rooms.filter(r => most(r) * r.max >= guests).map(r => Math.ceil(guests / r.max)));
/** Whether the numbers make sense for one kind of room. Whether that many are free is checked apart. */
export const partyFits = (s: Pick<Stay, 'guests' | 'children' | 'rooms'>, max: number) =>
  [s.guests, s.children, s.rooms].every(Number.isInteger) && s.rooms >= 1 && s.rooms <= MAX_ROOMS && s.children >= 0 && s.children < s.guests && s.guests <= Math.min(MAX_GUESTS, max * s.rooms);

export function dateProblem(from: unknown, to: unknown): DateProblem | null {
  if (!isDate(from) || !isDate(to) || to <= from) return 'bad';
  if (from < today()) return 'past';
  return nightCount(from, to) > MAX_NIGHTS ? 'long' : null;
}
/** 0780000000, for the two networks that offer mobile money in Rwanda. Null if it isn't one of theirs. */
export function momoNumber(raw: string, net: Network): string | null {
  const n = raw.replace(/[\s-]/g, '').replace(/^(\+|00)?250/, '0');
  return (net === 'mtn' ? /^07[89]\d{7}$/ : /^07[23]\d{7}$/).test(n) ? n : null;
}
/** off: what the owner switched off, from the site's content. The phone number is always needed, so the guesthouse can answer. */
export function contactProblems(c: { name: string; phone: string; email: string }, off: string[] = []): Field[] {
  const bad: Field[] = [];
  if (!c.name.trim()) bad.push('name');
  if (c.phone.replace(/\D/g, '').length < 9) bad.push('phone');
  const email = c.email.trim(), needed = !off.includes('ask.must');
  if (!off.includes('ask.email') && (email || needed) && !/^\S+@\S+\.\S+$/.test(email)) bad.push('email');
  return bad;
}
