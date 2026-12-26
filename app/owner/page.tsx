import { Logo, guestsText } from '@/components/bits';
import { isOwner, loginReady } from '@/lib/auth';
import { ownerData, type Status } from '@/lib/bookings';
import { day, money } from '@/lib/format';
import { refreshOpen } from '@/lib/payments';
import { ROOMS, SITE, room } from '@/lib/site';
import { logout, samples, toggle } from './actions';
import { Choices, Login, type Choice } from './Forms';

export const dynamic = 'force-dynamic';

const LABEL: Record<Status, string> = { request: 'New request', held: 'Payment pending', confirmed: 'Confirmed, unpaid', paid: 'Deposit paid', full: 'Paid in full', released: 'Not paid, released', declined: 'Declined', cancelled: 'Cancelled', refund_due: 'Refund needed', refunded: 'Cancelled, refunded' };
const CHOICES: Partial<Record<Status, Choice[]>> = {
  request: [{ to: 'confirmed', label: 'Confirm' }, { to: 'declined', label: 'Decline', ask: 'Decline this request? This can’t be undone.' }],
  confirmed: [{ to: 'full', label: 'Mark as paid' }, { to: 'cancelled', label: 'Cancel', ask: 'Cancel this booking and free the room? This can’t be undone.' }],
  paid: [{ to: 'full', label: 'Mark as paid' }, { to: 'refund_due', label: 'Cancel', ask: 'Cancel this booking and free the room? You will need to send the deposit back yourself.' }],
  refund_due: [{ to: 'refunded', label: 'I’ve sent the refund', ask: 'Have you sent the money back? This only marks it as done.' }],
};

export default async function Owner() {
  const owner = await isOwner();
  const top = <header><Logo href="/en" /><b>Owner’s page</b>{owner && <form action={logout}><button className="txt">Log out</button></form>}</header>;
  if (!owner) return <>{top}<main className="band stack"><h1>Owner’s login</h1>{loginReady() ? <Login /> : <p>Set OWNER_PASSWORD (at least 10 characters) and SESSION_SECRET (at least 32) to turn this page on. The README explains how.</p>}</main></>;

  await refreshOpen();
  const { bookings, calendar, counts } = await ownerData(), units = ROOMS.reduce((a, r) => a + r.units, 0);
  return <>{top}<main>
    <section className="band"><div className="head"><h1>Bookings</h1><p>Bookings made on the guest site appear here.</p></div>
      <div className="three nums"><p><b>{counts.requests}</b>requests to answer</p><p><b>{counts.tonight} of {units}</b>rooms taken tonight</p><p><b>{counts.arriving}</b>arriving today</p></div></section>
    <section className="band" style={{ paddingTop: 0 }}><div className="head"><h2>Next 14 nights</h2><p>Each square shows rooms still free. Tap one to close or reopen that night.</p></div>
      <form action={toggle} className="scroll" tabIndex={0} role="region" aria-label="Calendar"><table>
        <thead><tr><th className="name">Room</th>{calendar[0]!.nights.map(({ night }) => <th key={night}>{day(night, 'en', { weekday: 'short' })}<br />{day(night, 'en', { day: 'numeric', month: 'short' })}</th>)}</tr></thead>
        <tbody>{calendar.map(({ room: r, nights }) => <tr key={r.id}><th className="name">{r.name.en.replace(' Room', '')}</th>{nights.map(x => <td key={x.night}>
          <button name="cell" value={`${r.id}|${x.night}`} className={x.closed ? 'x' : !x.free ? 'f' : x.free < r.units ? 'p' : ''} aria-label={`${r.name.en}, ${day(x.night, 'en')}: ${x.closed ? 'closed' : `${x.free} free`}`}>{x.closed ? 'Shut' : x.free || 'Full'}</button></td>)}</tr>)}</tbody>
      </table></form></section>
    <section className="band" style={{ paddingTop: 0 }}><div className="head"><h2>All bookings</h2></div>
      {bookings.map(b => <article key={b.id} className="item">
        <div><b>{b.name}</b><br /><span className="small soft">{b.ref}{b.sample && ', sample'}<br />{b.phone}<br />{b.email}</span></div>
        <div>{room(b.room_id)?.name.en ?? b.room_id}, {guestsText(b.guests, 'en')}<br />{day(b.check_in, 'en')} – {day(b.check_out, 'en')}{b.pickup && <><br /><b>Airport pickup</b></>}{b.note && <><br /><span className="soft small">“{b.note}”</span></>}</div>
        <div><span className={`tag ${b.status}`}>{LABEL[b.status]}</span><br />{money(b.total, 'en')}<br /><span className="soft small">{money(b.paid, 'en')} {b.status === 'refund_due' ? 'to send back. This site can’t send it for you.' : 'received'}</span></div>
        <Choices id={b.id} name={b.ref} choices={CHOICES[b.status] ?? []} /></article>)}
      {!bookings.length && <div className="stack"><p>No bookings yet.</p>{SITE.demo && <form action={samples}><button className="sec">Add made-up sample bookings</button></form>}</div>}</section>
  </main></>;
}
