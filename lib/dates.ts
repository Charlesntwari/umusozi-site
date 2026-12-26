// Dates are plain YYYY-MM-DD text, so no time zone can shift a night.
const DAY = 86_400_000;
const ms = (d: string) => Date.parse(d + 'T00:00:00Z');
export const isDate = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(ms(d)) && new Date(ms(d)).toISOString().startsWith(d);
export const addDays = (d: string, n: number) => new Date(ms(d) + n * DAY).toISOString().slice(0, 10);
export const nightCount = (a: string, b: string) => Math.round((ms(b) - ms(a)) / DAY);
export const nights = (a: string, b: string) => Array.from({ length: Math.max(0, nightCount(a, b)) }, (_, i) => addDays(a, i));
/** Today in Kigali, wherever the server or visitor is. */
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kigali', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
