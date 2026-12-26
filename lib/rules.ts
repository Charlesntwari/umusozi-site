// Checks shared by the browser and the server. No database code here.
import { addDays, isDate, nightCount, today } from './dates';

export type Network = 'mtn' | 'airtel';
export type DateProblem = 'bad' | 'past' | 'long';
export type Field = 'name' | 'phone' | 'email' | 'momo' | 'dates' | 'room';
/** How deposits work here. test: MTN's test environment. off: guests can only send requests. */
export type PayMode = 'simulated' | 'test' | 'live' | 'off';
export interface Stay { in: string; out: string; guests: number }
export const usualStay = (): Stay => ({ in: addDays(today(), 3), out: addDays(today(), 5), guests: 2 });
export const MAX_NIGHTS = 30;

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
export function contactProblems(c: { name: string; phone: string; email: string }): Field[] {
  const bad: Field[] = [];
  if (!c.name.trim()) bad.push('name');
  if (c.phone.replace(/\D/g, '').length < 9) bad.push('phone');
  if (!/^\S+@\S+\.\S+$/.test(c.email.trim())) bad.push('email');
  return bad;
}
