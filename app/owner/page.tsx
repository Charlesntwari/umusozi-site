import Link from 'next/link';
import { Logo, Photo, nightsText } from '@/components/bits';
import { isOwner, loginReady } from '@/lib/auth';
import { ownerData, type Booking, type Status } from '@/lib/bookings';
import { nightCount, today } from '@/lib/dates';
import { day, money, party, roomName } from '@/lib/format';
import { refreshOpen } from '@/lib/payments';
import type { Content } from '@/lib/content';
import { SITE, type Room } from '@/lib/site';
import { published } from '@/lib/store';
import { T } from '@/lib/text';
import { logout, samples, toggle } from './actions';
import { guestMessage, waNumber } from '@/lib/updates';
import { Choices, Login, Tell, type Choice } from './Forms';

export const dynamic = 'force-dynamic';

const LABEL: Record<Status, string> = { request: 'New request', held: 'Payment pending', confirmed: 'Confirmed, unpaid', paid: 'Deposit paid', full: 'Paid in full', released: 'Not paid, released', declined: 'Declined', cancelled: 'Cancelled', refund_due: 'Refund needed', refunded: 'Cancelled, refunded' };
const CHOICES: Partial<Record<Status, Choice[]>> = {
  request: [{ to: 'confirmed', label: 'Confirm' }, { to: 'declined', label: 'Decline', ask: { title: 'Decline this request?', text: 'This can’t be undone.', no: 'Keep request' } }],
  confirmed: [{ to: 'full', label: 'Mark as paid' }, { to: 'cancelled', label: 'Cancel booking', ask: { title: 'Cancel this booking?', text: 'The room becomes free again. This can’t be undone.', no: 'Keep booking' } }],
  paid: [{ to: 'full', label: 'Mark as paid' }, { to: 'refund_due', label: 'Cancel booking', ask: { title: 'Cancel this booking?', text: 'The room becomes free again. You will need to send the deposit back yourself.', no: 'Keep booking' } }],
  refund_due: [{ to: 'refunded', label: 'I’ve sent the refund', ask: { title: 'Have you sent the money back?', text: 'This only marks it as done. The site doesn’t send any money.', no: 'Not yet' } }],
};
const VIEWS = { coming: 'Current and upcoming', past: 'Past and closed', all: 'All' } as const;
type View = keyof typeof VIEWS;
const OPEN: Status[] = ['held', 'confirmed', 'paid', 'full'], WAITING: Status[] = ['request', 'refund_due'];
const short = (id: string, rooms: Room[]) => (rooms.find(r => r.id === id)?.name.en ?? id).replace(' Room', '');

/** Puts stays on as few lines as possible. A guest can arrive on the day another leaves. */
function lanes(stays: Booking[]) {
  const ends: string[] = [];
  // A booking for two rooms gets two bars.
  return stays.flatMap(b => Array.from({ length: b.rooms }, (_, i) => {
    const free = ends.findIndex(e => e <= b.check_in), lane = free < 0 ? ends.length : free;
    ends[lane] = b.check_out;
    return { b, lane, i };
  }));
}

/** Whether the guest knows about the latest change. A new request and a deposit are shown to them on the site itself. */
function News({ b, c }: { b: Booking; c: Content }) {
  const message = b.sample ? null : guestMessage(b, c), to = waNumber(b.phone), [status, how] = (b.told ?? '').split(':');
  if (!message) return null;
  return <><p className="small soft">{status === b.status ? (how === 'email' ? 'Guest told by email.' : 'Update opened in WhatsApp.') : !['request', 'paid', 'full'].includes(b.status) && b.check_out >= today() && <b>Guest not told yet.</b>}</p>
    {to && <Tell id={b.id} status={b.status} name={b.ref} href={`https://wa.me/${to}?text=${encodeURIComponent(message.text)}`} />}</>;
}
function Card({ b, c }: { b: Booking; c: Content }) {
  const { rooms } = c;
  return <article className={`bk ${b.status}`} id={b.ref}>
    <div className="who"><h3>{b.name}</h3><p className="small soft">{b.ref}{b.sample && ', sample'}</p><p className="small"><a href={`tel:${b.phone.replace(/[^+\d]/g, '')}`}>{b.phone}</a>{b.email && <><br /><a href={`mailto:${b.email}`}>{b.email}</a></>}</p></div>
    <div><p><b>{day(b.check_in, 'en')} – {day(b.check_out, 'en')}</b></p><p>{roomName(rooms.find(r => r.id === b.room_id)?.name.en ?? b.room_id, b.rooms)}, {nightsText(nightCount(b.check_in, b.check_out), T.en)}, {party(b, T.en)}</p>
      {b.pickup && <p><b>Airport pickup</b></p>}{b.note && <p className="soft">“{b.note}”</p>}</div>
    <div className="paid"><span className={`tag ${b.status}`}>{LABEL[b.status]}</span><p><b>{money(b.total, 'en')}</b></p>
      <span className="meter" aria-hidden="true"><i style={{ width: `${Math.min(100, (b.paid / (b.total || 1)) * 100)}%` }} /></span>
      <p className="small soft">{money(b.paid, 'en')} {b.status === 'refund_due' ? 'to send back. This site can’t send it for you.' : 'received'}</p></div>
    <div className="acts"><Choices id={b.id} name={b.ref} choices={CHOICES[b.status] ?? []} urgent={WAITING.includes(b.status)} /><News b={b} c={c} /></div></article>;
}
const People = ({ title, list, none, rooms }: { rooms: Room[]; title: string; list: Booking[]; none: string }) => <div className="people"><h2>{title}</h2>
  {list.length ? <ul>{list.map(b => <li key={b.id}><Link href={`/owner?show=all#${b.ref}`}>{b.name}</Link><span>{roomName(short(b.room_id, rooms), b.rooms)}, {party(b, T.en)}{b.pickup && ', airport pickup'}</span></li>)}</ul> : <p>{none}</p>}</div>;

export default async function Owner({ searchParams }: PageProps<'/owner'>) {
  const c = await published(), { rooms, photos, info } = c;
  if (!(await isOwner())) return <main className="gate"><Photo p={photos.hero} lang="en" className="scene" sizes="60vw" decor first />
    <div className="stack"><Logo href="/en" name={info.name} /><h1>Owner’s login</h1>{loginReady() ? <Login /> : <p>Set OWNER_PASSWORD (at least 10 characters) and SESSION_SECRET (at least 32) to turn this page on. The README explains how.</p>}</div></main>;

  await refreshOpen();
  const asked = (await searchParams).show, view: View = asked === 'past' || asked === 'all' ? asked : 'coming';
  const { bookings, stays, calendar, counts } = await ownerData(), units = rooms.reduce((a, r) => a + r.units, 0), now = today();
  const waiting = bookings.filter(b => WAITING.includes(b.status)), sure = stays.filter(b => b.status !== 'held');
  const coming = bookings.filter(b => OPEN.includes(b.status) && b.check_out >= now).sort((a, b) => a.check_in.localeCompare(b.check_in));
  const list = { coming, past: bookings.filter(b => !WAITING.includes(b.status) && !coming.includes(b)), all: bookings }[view];
  const at = (d: string) => Math.round((Date.parse(d) - Date.parse(now)) / 864e5);

  return <><header><Logo href="/en" name={info.name} /><nav aria-label="Owner’s page"><a href="#today">Today</a><a href="#nights">Calendar</a><a href="#bookings">Bookings</a><a href="/owner/site">Website</a></nav><form action={logout}><button className="txt">Log out</button></form></header><main className="desk">
    <section className="band deep now" id="today">
      <div className="head"><h1>{day(now, 'en', { weekday: 'long', day: 'numeric', month: 'long' })}</h1></div>
      <div className="tonight"><div className="full"><p className="huge">{counts.tonight}<span> of {units}</span></p><p>rooms taken tonight</p>
        <div className="keys" aria-hidden="true">{Array.from({ length: units }, (_, i) => <i key={i} className={i < counts.tonight ? 'in' : ''} />)}</div></div>
        <People rooms={rooms} title="Arriving today" list={sure.filter(b => b.check_in === now)} none="Nobody arrives today." />
        <People rooms={rooms} title="Leaving today" list={sure.filter(b => b.check_out === now)} none="Nobody leaves today." /></div></section>

    {waiting.length > 0 && <section className="band"><div className="head"><h2>Waiting for you</h2><p>{counts.requests > 0 ? 'A request doesn’t hold the room until you confirm it.' : 'Send these guests their money back.'}</p></div>{waiting.map(b => <Card key={b.id} b={b} c={c} />)}</section>}

    <section className="band" id="nights"><div className="head"><h2>Next 14 nights</h2><p>The numbers are rooms still free. Tap one to close or reopen that night. The bars are your guests.</p></div>
      <form action={toggle} className="board" tabIndex={0} role="region" aria-label="Calendar"><div className="sheet">
        <div className="track days"><span className="name" />{calendar[0]!.nights.map(({ night }) => <span key={night} className={[0, 6].includes(new Date(night).getUTCDay()) ? 'day we' : 'day'}>{day(night, 'en', { weekday: 'short' })}<b>{day(night, 'en', { day: 'numeric' })}</b></span>)}</div>
        {calendar.map(({ room: r, nights }) => <div key={r.id} className="track" role="group" aria-label={r.name.en}>
          <span className="name">{short(r.id, rooms)}<small>{r.units} {r.units > 1 ? 'rooms' : 'room'}</small></span>
          {nights.map(x => <button key={x.night} name="cell" value={`${r.id}|${x.night}`} className={x.closed ? 'x' : !x.free ? 'f' : x.free < r.units ? 'p' : ''} aria-label={`${r.name.en}, ${day(x.night, 'en')}: ${x.closed ? 'closed' : `${x.free} free`}`}>{x.closed ? 'Shut' : x.free || 'Full'}</button>)}
          {Array.from({ length: r.units }, (_, i) => <i key={i} className="lane" style={{ gridRow: i + 2 }} />)}
          {/* Two columns a day: guests arrive in the second half and leave in the first. */}
          {lanes(stays.filter(b => b.room_id === r.id)).map(({ b, lane, i }) => <Link key={b.id + i} href={`/owner?show=all#${b.ref}`} className={`bar ${b.status}`} title={`${b.name}, ${LABEL[b.status].toLowerCase()}`}
            style={{ gridRow: lane + 2, gridColumn: `${Math.max(1, at(b.check_in) * 2 + 2) + 1} / ${Math.min(29, at(b.check_out) * 2 + 2) + 1}` }}><span>{b.name}</span></Link>)}
        </div>)}</div></form>
      <ul className="key"><li className="full">Paid in full</li><li className="paid">Deposit paid</li><li className="confirmed">Confirmed, unpaid</li><li className="held">Payment pending</li></ul></section>

    <section className="band" id="bookings"><div className="head"><h2>Bookings</h2></div>
      {bookings.length > 0 && <nav className="tabs" aria-label="Which bookings">{(Object.keys(VIEWS) as View[]).map(v => <Link key={v} href={`/owner?show=${v}#bookings`} scroll={false} aria-current={v === view ? 'page' : undefined}>{VIEWS[v]}</Link>)}</nav>}
      {list.filter(b => !waiting.includes(b)).map(b => <Card key={b.id} b={b} c={c} />)}
      {!bookings.length ? <div className="stack"><p>No bookings yet. They appear here as soon as a guest books on the site.</p>{SITE.demo && <form action={samples}><button className="sec">Add made-up sample bookings</button></form>}</div>
        : !list.some(b => !waiting.includes(b)) && <p>Nothing here{waiting.length > 0 && ' besides the bookings waiting for you above'}.</p>}</section>
  </main></>;
}
