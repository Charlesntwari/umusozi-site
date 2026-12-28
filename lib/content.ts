// Everything the owner can change: which fields there are, what each may hold, and how changes sit on top of the defaults.
// No database code here, so it can be tested on its own. lib/store.ts saves and publishes.
import { today, isDate } from './dates';
import { INFO, LANGS, NEARBY, PHOTOS, ROOMS, moreOf, type Info, type Lang, type Photo, type Room } from './site';
import { T, type Say, type Text } from './text';
import { THEMES, type Mode, type ThemeId } from './themes';

export type Both = Record<Lang, string>;
export type Value = string | number | Both;
export type Changes = Record<string, Value>;
/** stale: texts where one language was changed and the other may need the same change. */
export interface Data { values: Changes; stale: Record<string, Lang> }
export const NOTHING: Data = { values: {}, stale: {} };
export interface Content { info: Info; rooms: Room[]; photos: Record<string, Photo>; nearby: { name: string; about: Both }[]; text: Record<Lang, Text>; theme: ThemeId; mode: Mode; off: string[] }

type Kind = 'both' | 'lines' | 'say' | 'text' | 'int' | 'email' | 'whatsapp' | 'src' | 'url' | 'theme' | 'mode' | 'flag';
/** What a form needs to know about a field. sw: the switch that hides it. */
export interface Field { path: string; label: string; group: string; kind: Kind; max: number; min: number; optional: boolean; keep: string[]; help?: string; sw?: string }
interface Spot extends Field { get(c: Content): Value; set(c: Content, v: Value): void }

// ---- The large sentence on the home page is written as one line: *words* stand out, [words](rooms) is a link. ----
const SAY = /\*([^*]+)\*|\[([^\]]+)\]\((rooms|location)\)/g;
export const sayText = (s: Say) => s.map(([w, k]) => (k === 'b' ? `*${w}*` : k ? `[${w}](${k})` : w)).join('');
export function readSay(line: string): Say {
  const out: Say = [];
  let at = 0;
  for (const m of line.matchAll(SAY)) {
    if (m.index > at) out.push([line.slice(at, m.index)]);
    out.push(m[1] ? [m[1], 'b'] : [m[2]!, m[3] as 'rooms' | 'location']);
    at = m.index + m[0].length;
  }
  if (at < line.length) out.push([line.slice(at)]);
  return out;
}

// ---- Which texts can be edited, by page. Notes that only belong to the demo are left out. ----
export const PAGES = {
  home: ['Home page', { line: 'Line under the large name', sub: 'Short introduction', say: 'Large sentence', roomsH: 'Rooms heading', viewH: 'View: heading', viewP: 'View: text', viewA: 'View: button', houseH: 'House: heading', houseP: 'House: text', houseA: 'House: button', hl: 'Highlight', endH: 'Closing: heading', endP: 'Closing: second line', endA: 'Closing: link' }],
  stay: ['Your stay', { stayH: 'Heading', facts: 'Fact', facH: 'Facilities heading', fac: 'Facility', aboutH: 'About: heading', aboutP: 'About: paragraph' }],
  location: ['Location', { locH: 'Heading', air: 'Name of the airport', city: 'Name of the centre', about: 'Word before the minutes', min: 'Short word for minutes', locP: 'Pickup text', map: 'Map: name for screen readers', nearH: 'Places nearby: heading' }],
  general: ['Menus, buttons and footer', { rooms: 'Menu and page title: Rooms', location: 'Menu: Location', stay: 'Menu: Your stay', check: 'Main button', chat: 'WhatsApp button', float: 'Floating chat button', roomsP: 'Note about prices', dates: 'Button on each room', pics: 'Button that opens the photos', prevPic: 'Previous photo, for screen readers', nextPic: 'Next photo, for screen readers', from: 'Word before a price', per: 'Words after a price', upto: 'Words before the number of guests', night: 'One night', nights: 'Several nights', guest1: 'One guest', guestN: 'Several guests', contact: 'Footer: contact', reception: 'Footer: reception', credits: 'Footer: before the photo credits', close: 'Close button', waMsg: 'WhatsApp message guests send', menu: 'Menu name for screen readers', home: 'Lost page: button', lostH: 'Lost page: heading', lostP: 'Lost page: text' }],
  booking: ['Booking steps', { steps: 'Step', b1: 'Step 1: heading', in: 'Check-in', out: 'Check-out', guests: 'Guests', party: 'Guests and rooms', roomsN: 'Number of rooms', adults: 'Adults', adultsP: 'Adults: age', children: 'Children', childrenP: 'Children: age', child1: 'One child', childN: 'Several children', room1: 'One room', roomN: 'Several rooms', fewer: 'Minus button, for screen readers', more: 'Plus button, for screen readers', done: 'Button that closes the guests', choose: 'Choose button', left: 'Rooms left', sold: 'No rooms left', small: 'Room too small', b2: 'Step 2: heading', name: 'Name field', phone: 'Phone field', email: 'Email field', req: 'Requests field', reqPh: 'Requests: example', pickup: 'Airport pickup', cont: 'Continue button', back: 'Back button', total: 'Total', change: 'Change button', b3: 'Step 3: heading', depNow: 'Pay now', depNowP: 'Pay now: text', later: 'Pay later', laterP: 'Pay later: text', with: 'Pay with', momoNo: 'Mobile money field', payBtn: 'Pay button', sendBtn: 'Send button', sending: 'While sending', bw: 'Waiting: heading', wP: 'Waiting: sent to', hold: 'Waiting: room held for', wReal: 'Waiting: what to do', phT: 'Payment request: heading', phP: 'Payment request: text', approve: 'Approve', decline: 'Decline' }],
  messages: ['Confirmations and errors', { okPaid: 'Booked: heading', okPaidP: 'Booked: text', okReq: 'Request sent: heading', okReqP: 'Request sent: text', confirmedH: 'Confirmed: heading', confirmedP: 'Confirmed: text', fullH: 'Paid in full: heading', fullP: 'Paid in full: text', declinedH: 'Declined: heading', declinedP: 'Declined: text', cancelledH: 'Cancelled: heading', cancelledP: 'Cancelled: text', refundH: 'Refund due: heading', refundP: 'Refund due: text', refundedH: 'Refunded: heading', refundedP: 'Refunded: text', failedH: 'Payment failed: heading', failed: 'Payment failed: text', expiredH: 'Time ran out: heading', expired: 'Time ran out: text', hi: 'Messages to guests: greeting', seeB: 'Messages to guests: before the link', ref: 'Booking reference', dep: 'Deposit paid', due: 'Due on arrival', owed: 'To be refunded', keep: 'Save this page', again: 'Book again', retry: 'Try again', seeRooms: 'Choose dates again', bad: 'Check-out before check-in', past: 'Date in the past', long: 'Stay too long', gone: 'Room just taken', newPrice: 'Price just changed', busy: 'Too many requests', offline: 'No connection', roomBad: 'No room chosen', eName: 'Name missing', ePhone: 'Phone wrong', eEmail: 'Email wrong', eMtn: 'MTN number wrong', eAir: 'Airtel number wrong' }],
} satisfies Record<string, [string, Partial<Record<keyof Text, string>>]>;
export type Page = keyof typeof PAGES;

// ---- What the owner can hide. Hiding keeps the words, so they are still there when it is shown again. ----
const ALONE = ['sub', 'say', 'roomsP', 'viewP', 'viewA', 'houseP', 'houseA', 'endP', 'locP'], ITEMS = ['hl', 'endA', 'facts', 'fac', 'aboutP'];
/** Whole parts of a page, by the tab that has their switch. */
export const PARTS: Record<string, Record<string, string>> = {
  home: { 'part.rooms': 'Rooms', 'part.view': 'The view', 'part.house': 'The house', 'part.hl': 'Highlights', 'part.end': 'Closing' },
  stay: { 'part.facts': 'Facts', 'part.fac': 'Facilities', 'part.about': 'About' },
  location: { 'part.trip': 'Travel times', 'part.map': 'Google map', 'part.photo': 'Photo of the view', 'part.near': 'Places nearby' },
  general: { 'part.chat': 'Floating chat button' },
  booking: { 'ask.email': 'Ask for an email address', 'ask.must': 'The email address must be filled in', 'ask.note': 'Ask for requests', 'ask.pickup': 'Offer an airport pickup' },
};
/** The second photos. The main ones are always shown. */
export const EXTRA = ['standard2', 'deluxe2', 'family2', 'viewSmall', 'houseSmall'];

const field = (path: string, label: string, group: string, kind: Kind, get: Spot['get'], set: (c: Content, v: never) => void, more: Partial<Field> = {}): Spot =>
  ({ path, label, group, kind, max: 200, min: 0, optional: false, keep: [], ...more, get, set: set as Spot['set'] });
const limit = (s: string) => (s.length <= 40 ? 120 : 800);

/** One entry for each text. Lists such as the facts give one entry for each line. */
function texts(): Spot[] {
  const out: Spot[] = [];
  for (const [page, [, keys]] of Object.entries(PAGES)) for (const [key, label] of Object.entries(keys)) {
    const walk = (en: unknown, at: number[]) => {
      if (Array.isArray(en) && key !== 'say') return en.forEach((x, i) => walk(x, [...at, i]));
      const holder = (c: Content, l: Lang) => at.slice(0, -1).reduce((o, i) => o[i], at.length ? (c.text[l] as any)[key] : c.text[l]) as any;
      const last = at.length ? at[at.length - 1]! : key, say = key === 'say';
      const name = at.length ? `${label} ${at[0]! + 1}${at.length > 1 ? (at[1] ? ': text' : ': title') : ''}` : label;
      out.push(field(['text', key, ...at].join('.'), name, page, say ? 'say' : 'both',
        c => Object.fromEntries(LANGS.map(l => [l, say ? sayText(holder(c, l)[last]) : holder(c, l)[last]])) as Both,
        (c, v: Both) => { for (const l of LANGS) holder(c, l)[last] = say ? readSay(v[l]) : v[l]; },
        { max: say ? 400 : limit(String(en)), sw: ALONE.includes(key) ? `text.${key}` : ITEMS.includes(key) && !at[1] ? `text.${key}.${at[0]}` : undefined, keep: String(en).match(/\{\w\}/g) ?? [], ...(say && { help: 'Put *stars* around words to make them stand out. Write [words](rooms) or [words](location) to make a link.' }) }));
    };
    walk(T.en[key as keyof Text], []);
  }
  return out;
}
function rooms(): Spot[] {
  return ROOMS.flatMap(({ id }) => {
    const at = (c: Content) => c.rooms.find(r => r.id === id)!, group = `room.${id}`;
    const both = (k: 'name' | 'bed' | 'text', label: string, max: number) => field(`${group}.${k}`, label, group, 'both', c => at(c)[k], (c, v: Both) => { at(c)[k] = v; }, { max, sw: k === 'name' ? undefined : `${group}.${k}` });
    const int = (k: 'price' | 'units' | 'max' | 'size', label: string, min: number, max: number, help?: string) => field(`${group}.${k}`, label, group, 'int', c => at(c)[k], (c, v: number) => { at(c)[k] = v; }, { min, max, help, sw: k === 'size' ? `${group}.size` : undefined });
    return [both('name', 'Name', 60), both('bed', 'Beds', 80), both('text', 'Description', 400),
      field(`${group}.has`, 'What it has', group, 'lines', c => Object.fromEntries(LANGS.map(l => [l, at(c).has[l].join('\n')])) as Both,
        (c, v: Both) => { at(c).has = Object.fromEntries(LANGS.map(l => [l, v[l].split('\n').filter(Boolean)])) as Room['has']; }, { max: 600, help: 'One on each line.', sw: `${group}.has` }),
      int('price', 'Price per night, in RWF', 100, 10_000_000, 'Bookings already made keep their price.'), int('units', 'How many of these rooms', 0, 50), int('max', 'Most guests', 1, 10), int('size', 'Size in m²', 1, 500)];
  });
}
export const PHOTO_NAMES: Record<string, string> = { hero: 'Home page: main photo', view: 'Home and Location: the view', viewSmall: 'Home page: small photo on the view', house: 'Home and Your stay: the house', houseSmall: 'Home page: small photo on the house', standard: 'Standard Room', standard2: 'Standard Room, second photo', deluxe: 'Deluxe Room', deluxe2: 'Deluxe Room, second photo', family: 'Family Room', family2: 'Family Room, second photo' };
const BLANKS = ROOMS.flatMap(r => moreOf(r.id));
function photos(): Spot[] {
  return [...Object.keys(PHOTOS), ...BLANKS].flatMap(id => {
    const optional = BLANKS.includes(id), group = `photo.${id}`, one = (k: 'src' | 'by' | 'from' | 'url', label: string, kind: Kind, more: Partial<Field>) => field(`${group}.${k}`, label, group, kind, c => c.photos[id]![k], (c, v: string) => { c.photos[id]![k] = v; }, more);
    return [one('src', 'File', 'src', { optional }), field(`${group}.alt`, 'What it shows', group, 'both', c => c.photos[id]!.alt, (c, v: Both) => { c.photos[id]!.alt = v; }, { max: 160, optional, help: 'Read aloud to guests who can’t see the photo.' }),
      one('by', 'Photographer', 'text', { optional: true, max: 80 }), one('from', 'Licence', 'text', { optional: true, max: 60 }), one('url', 'Link to the original', 'url', { optional: true, max: 400 })];
  });
}
const PLACES = 6;
function contact(): Spot[] {
  const info = (k: 'name' | 'area' | 'phone' | 'email' | 'whatsapp', label: string, kind: Kind, more: Partial<Field> = {}) => field(`info.${k}`, label, 'contact', kind, c => c.info[k], (c, v: string) => { c.info[k] = v; }, { max: 80, ...more });
  const mins = (k: 'airportMin' | 'cityMin', label: string) => field(`info.${k}`, label, 'contact', 'int', c => c.info[k], (c, v: number) => { c.info[k] = v; }, { min: 1, max: 600 });
  return [info('name', 'Guesthouse name', 'text', { max: 50 }), info('area', 'Area', 'text', { help: 'Also the place shown on the map. Write a full address for an exact spot.' }), info('phone', 'Phone', 'text', { max: 40, sw: 'info.phone' }), info('email', 'Email', 'email', { sw: 'info.email' }),
    info('whatsapp', 'WhatsApp number', 'whatsapp', { optional: true, help: 'With the country code, such as 250788123456. Empty: the site shows no WhatsApp buttons.' }),
    field('info.reception', 'Reception hours', 'contact', 'both', c => c.info.reception, (c, v: Both) => { c.info.reception = v; }, { max: 100, sw: 'info.reception' }),
    mins('airportMin', 'Minutes to the airport'), mins('cityMin', 'Minutes to the centre'),
    ...Array.from({ length: PLACES }, (_, i) => [
      field(`near.${i}.name`, `Place ${i + 1}`, 'contact', 'text', c => c.nearby[i]!.name, (c, v: string) => { c.nearby[i]!.name = v; }, { optional: true, max: 80, help: i ? undefined : 'Leave the name empty to hide a place.' }),
      field(`near.${i}.about`, `Place ${i + 1}: what it is`, 'contact', 'both', c => c.nearby[i]!.about, (c, v: Both) => { c.nearby[i]!.about = v; }, { optional: true, max: 160 })]).flat()];
}
const look: Spot[] = [field('look.theme', 'Colours', 'look', 'theme', c => c.theme, (c, v: ThemeId) => { c.theme = v; }), field('look.mode', 'Light or dark', 'look', 'mode', c => c.mode, (c, v: Mode) => { c.mode = v; })];

const shown: Spot[] = [...texts(), ...rooms(), ...photos(), ...contact(), ...look];
/** Every switch. Each one is saved as a field of its own: 1 is hidden. */
export const SWITCHES = [...new Set([...shown.flatMap(f => f.sw ?? []), ...Object.values(PARTS).flatMap(p => Object.keys(p)), ...ROOMS.map(r => `room.${r.id}`), ...EXTRA.map(id => `photo.${id}`)])];
const flags = SWITCHES.map(k => field(`off.${k}`, k, 'switch', 'flag', c => +c.off.includes(k), (c, v: number) => { if (v) c.off.push(k); }));
export const FIELDS: Spot[] = [...shown, ...flags];
const BY_PATH = new Map(FIELDS.map(f => [f.path, f]));
export const isTwo = (f: Pick<Field, 'kind'>) => f.kind === 'both' || f.kind === 'lines' || f.kind === 'say';
export const same = (a: unknown, b: unknown) => (typeof a === 'object' && a && typeof b === 'object' && b ? LANGS.every(l => (a as Both)[l] === (b as Both)[l]) : a === b);

const start = (): Content => structuredClone({ info: INFO, rooms: ROOMS, photos: { ...PHOTOS, ...Object.fromEntries(BLANKS.map(id => [id, { src: '', alt: { en: '', fr: '' }, by: '', from: '', url: '' }])) }, nearby: [...NEARBY, ...Array.from({ length: PLACES - NEARBY.length }, () => ({ name: '', about: { en: '', fr: '' } }))], text: T, theme: 'cream', mode: 'auto', off: [] });
const DEFAULTS = start();
export const defaultOf = (path: string) => BY_PATH.get(path)!.get(DEFAULTS);

const clean = (s: string, lines: boolean) => s.normalize('NFC').replace(/\r\n?/g, '\n').replace(lines ? /[^\S\n]+/g : /\s+/g, ' ').split('\n').map(x => x.trim()).filter(Boolean).join('\n');
export const isHttps = (s: string) => { try { return new URL(s).protocol === 'https:'; } catch { return false; } };
export const UPLOAD = /^\/img\/u\/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Checks one value from a form or the database. `errors` names the language when only one of the two is wrong. */
export function check(path: string, raw: unknown): { value: Value } | { errors: Partial<Record<Lang | 'one', string>> } {
  const f = BY_PATH.get(path);
  if (!f) return { errors: { one: 'This can’t be changed.' } };
  if (isTwo(f)) {
    const b = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, value = {} as Both, errors: Partial<Record<Lang, string>> = {};
    for (const l of LANGS) {
      const s = (value[l] = typeof b[l] === 'string' ? clean(b[l], f.kind === 'lines') : ''), gone = f.keep.filter(k => !s.includes(k));
      if (!s && !f.optional) errors[l] = 'Write something here.';
      else if (s.length > f.max) errors[l] = `Use at most ${f.max} characters. This has ${s.length}.`;
      else if (gone.length) errors[l] = `Keep ${gone.join(' ')} in the text. The site fills it in.`;
    }
    return Object.keys(errors).length ? { errors } : { value };
  }
  if (f.kind === 'flag') return raw === 0 || raw === 1 ? { value: raw } : { errors: { one: 'Choose on or off.' } };
  if (f.kind === 'int') {
    const n = typeof raw === 'number' ? raw : typeof raw === 'string' && /^\s*\d+\s*$/.test(raw) ? Number(raw) : NaN;
    return Number.isInteger(n) && n >= f.min && n <= f.max ? { value: n } : { errors: { one: `Enter a whole number from ${f.min} to ${f.max}.` } };
  }
  const s = typeof raw === 'string' ? clean(raw, false) : '', no = (one: string) => ({ errors: { one } });
  if (f.kind === 'theme') return Object.hasOwn(THEMES, s) ? { value: s } : no('Choose one of the colour combos.');
  if (f.kind === 'mode') return ['auto', 'light', 'dark'].includes(s) ? { value: s } : no('Choose light, dark or automatic.');
  if (!s) return f.optional ? { value: '' } : no('Write something here.');
  if (s.length > f.max) return no(`Use at most ${f.max} characters.`);
  if (f.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return no('Enter an email address, like name@example.com.');
  if (f.kind === 'url' && !isHttps(s)) return no('Enter a full address that starts with https://');
  if (f.kind === 'src' && !UPLOAD.test(s) && s !== f.get(DEFAULTS)) return no('Upload the photo again.');
  if (f.kind === 'whatsapp') { const d = s.replace(/[\s+()-]/g, ''); return /^\d{8,15}$/.test(d) ? { value: d } : no('Enter 8 to 15 digits, with the country code first.'); }
  return { value: s };
}

/** True when a switch also covers this field. */
export const covers = (sw: string, path: string) => path === sw || path.startsWith(sw + '.');
/** Empties what the owner has hidden. The pages leave out whatever is empty. */
function hide(c: Content) {
  for (const sw of c.off) {
    const room = c.rooms.find(r => sw === `room.${r.id}`);
    if (room) room.off = true;
    else if (sw.startsWith('photo.')) delete c.photos[sw.slice(6)];
    else for (const f of shown) if (covers(sw, f.path)) f.set(c, isTwo(f) ? { en: '', fr: '' } : f.kind === 'int' ? 0 : '');
  }
  for (const id of BLANKS) if (!c.photos[id]!.src) delete c.photos[id];
  // A guesthouse without any room can't take bookings.
  if (c.rooms.every(r => r.off)) for (const r of c.rooms) delete r.off;
}
/** The defaults with the owner's changes on top. Changes that no longer fit the code are skipped. The owner's forms also need what is hidden. */
export function merge(values: Changes, withHidden = false): Content {
  const c = start();
  for (const [path, raw] of Object.entries(values)) { const r = check(path, raw); if ('value' in r) BY_PATH.get(path)!.set(c, r.value); }
  if (!withHidden) hide(c);
  return c;
}
/** Applies saved fields to a draft, and notes where a translation may be out of date. */
export function change(data: Data, next: Changes, stillRight: string[] = []): Data {
  const values = { ...data.values }, stale = { ...data.stale };
  for (const [path, v] of Object.entries(next)) {
    const base = defaultOf(path), old = values[path] ?? base;
    if (typeof v === 'object' && typeof old === 'object') {
      const moved = LANGS.filter(l => v[l] !== old[l]);
      if (moved.length === LANGS.length || (moved[0] && stale[path] === moved[0]) || same(v, base)) delete stale[path];
      else if (moved[0]) stale[path] = moved[0] === 'en' ? 'fr' : 'en';
    }
    if (same(v, base)) delete values[path]; else values[path] = v;
  }
  for (const p of stillRight) delete stale[p];
  return { values, stale };
}
export const differences = (a: Changes, b: Changes) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(p => BY_PATH.has(p) && !same(a[p] ?? defaultOf(p), b[p] ?? defaultOf(p)));

// ---- Banners ----
export interface Banner { kind: 'strip' | 'large'; title: Both; text: Both; button: Both; link: string; photo: string; alt: Both; from: string; to: string }
export const LINKS = { '': 'No button', '/book': 'Booking', '/rooms': 'Rooms', '/location': 'Location', '/stay': 'Your stay' } as const;
export function readBanner(raw: Record<string, unknown>): { banner: Banner } | { errors: Record<string, string> } {
  const errors: Record<string, string> = {}, one = (k: string) => (typeof raw[k] === 'string' ? clean(raw[k], false) : '');
  const kind = raw.kind === 'large' ? 'large' : 'strip', link = one('link'), photo = kind === 'large' ? one('photo') : '';
  const two = (k: string, max: number, need: boolean) => {
    const b = (raw[k] ?? {}) as Record<string, unknown>;
    return Object.fromEntries(LANGS.map(l => {
      const s = typeof b[l] === 'string' ? clean(b[l], false) : '';
      if (need && !s) errors[`${k}|${l}`] = 'Write something here.';
      else if (s.length > max) errors[`${k}|${l}`] = `Use at most ${max} characters. This has ${s.length}.`;
      return [l, need || kind === 'large' ? s : ''];
    })) as Both;
  };
  const banner: Banner = { kind, title: two('title', 80, kind === 'large'), text: two('text', kind === 'strip' ? 140 : 400, true), button: two('button', 40, !!link), link, photo, alt: two('alt', 160, !!photo), from: one('from'), to: one('to') };
  if (!link) banner.button = { en: '', fr: '' };
  if (link && !Object.hasOwn(LINKS, link) && !isHttps(link)) errors.link = 'Enter a full address that starts with https://';
  if (photo && !UPLOAD.test(photo)) errors.photo = 'Upload the photo again.';
  if (banner.from && !isDate(banner.from)) errors.from = 'Choose a date.';
  if (banner.to && !isDate(banner.to)) errors.to = 'Choose a date.';
  else if (banner.from && banner.to && banner.to < banner.from) errors.to = 'The last day must not be before the first day.';
  return Object.keys(errors).length ? { errors } : { banner };
}
/** Both dates count: a banner "to 5 January" is still there on 5 January, Kigali time. */
export const bannerState = (b: Pick<Banner, 'from' | 'to'>, now = today()) => (b.from && now < b.from ? 'soon' : b.to && now > b.to ? 'over' : 'on');
