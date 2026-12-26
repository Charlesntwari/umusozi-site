import { SITE, type Lang } from './site';
export const money = (n: number, l: Lang) => SITE.currency + '\u00a0' + n.toLocaleString(l === 'fr' ? 'fr-FR' : 'en-US');
export const day = (d: string, l: Lang, o: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(d + 'T00:00:00Z').toLocaleDateString(l === 'fr' ? 'fr-FR' : 'en-GB', { ...o, timeZone: 'UTC' });
export const count = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
