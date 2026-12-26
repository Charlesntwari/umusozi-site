import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Photo, Steps, nightsText } from '@/components/bits';
import { ClearDraft } from '@/components/ClearDraft';
import { Waiting } from '@/components/Waiting';
import type { Status } from '@/lib/bookings';
import { nightCount } from '@/lib/dates';
import { day, money } from '@/lib/format';
import { ownerMessage } from '@/lib/notify';
import { pageLang } from '@/lib/page';
import { bookingState, payMode } from '@/lib/payments';
import { SITE } from '@/lib/site';
import type { Text } from '@/lib/text';

// The key in this address is the guest's only proof, so keep the page out of search engines.
export const generateMetadata = async ({ params }: PageProps<'/[lang]/booking/[key]'>): Promise<Metadata> => ({ title: (await pageLang(params)).t.ref, robots: { index: false, follow: false } });

const says: Record<Exclude<Status, 'held' | 'released'>, (t: Text) => [string, string]> = {
  request: t => [t.okReq, t.okReqP], confirmed: t => [t.confirmedH, t.confirmedP], paid: t => [t.okPaid, t.okPaidP], full: t => [t.fullH, t.fullP],
  declined: t => [t.declinedH, t.declinedP], cancelled: t => [t.cancelledH, t.cancelledP], refund_due: t => [t.refundH, t.refundP], refunded: t => [t.refundedH, t.refundedP],
};

export default async function BookingPage({ params }: PageProps<'/[lang]/booking/[key]'>) {
  const { lang, t, c } = await pageLang(params), state = await bookingState((await params).key);
  if (!state) notFound();
  const { booking: b, payment } = state, r = c.rooms.find(x => x.id === b.room_id), status = b.status;
  const again = `/${lang}/book?${new URLSearchParams({ room: b.room_id, in: b.check_in, out: b.check_out, guests: String(b.guests) })}`;

  if (status === 'held') return <section className="band"><Steps t={t} at={3} /><div className="stack"><h1>{t.bw}</h1>
    <Waiting lang={lang} id={b.id} deposit={b.deposit} phone={payment?.phone ?? ''} mode={payMode()} seconds={Math.max(0, Math.ceil((b.hold_until!.getTime() - Date.now()) / 1000))} /></div></section>;
  if (status === 'released') { const failed = payment?.status === 'failed'; return <section className="band"><Steps t={t} at={3} /><div className="stack"><h1>{failed ? t.failedH : t.expiredH}</h1><p role="alert">{failed ? t.failed : t.expired}</p>
    <div className="row"><Link className="btn pri" href={`${again}&step=3`}>{t.retry}</Link><Link className="btn sec" href={again}>{t.seeRooms}</Link></div></div></section>; }

  const [title, text] = says[status](t), good = ['request', 'confirmed', 'paid', 'full'].includes(status), owed = status === 'refund_due';
  return <section className="band"><ClearDraft />{good && <Steps t={t} at={4} />}<div className={SITE.demo ? 'two' : ''}>
    <div className="done">{good && <svg className="tick" width="72" height="72" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="32" /><path d="M22 37l10 10 19-21" /></svg>}
      <h1>{title}</h1><p>{text}</p>
      <div className="ticket"><Photo p={c.photos[b.room_id]} lang={lang} />
        <div className="legs"><p><span>{t.in}</span><b>{day(b.check_in, lang)}</b><span>{t.facts[0]![1]}</span></p><p><span>{t.out}</span><b>{day(b.check_out, lang)}</b><span>{t.facts[1]![1]}</span></p></div>
      <dl className="tear"><dt>{t.ref}</dt><dd className="price">{b.ref}</dd><dt>{r?.name[lang] ?? b.room_id}</dt><dd>{nightsText(nightCount(b.check_in, b.check_out), t)}</dd>
        <dt>{t.total}</dt><dd>{money(b.total, lang)}</dd>
        {good && status !== 'full' && <><dt>{t.dep}</dt><dd>{money(b.paid, lang)}</dd><dt>{t.due}</dt><dd><b>{money(b.total - b.paid, lang)}</b></dd></>}
        {owed && <><dt>{t.owed}</dt><dd><b>{money(b.paid, lang)}</b></dd></>}</dl></div>
      {good && <p className="soft small">{t.facts[2]!.join(': ')}<br />{t.keep}</p>}
      {!SITE.demo && <div><Link className="btn sec" href={`/${lang}/book`}>{t.again}</Link></div>}</div>
    {SITE.demo && <div className="stack"><h3>{t.ownerGets}</h3><p className="wa">{ownerMessage(b, c.rooms)}</p><div className="row"><a className="btn pri" href="/owner">{t.seeOwner}</a><Link className="btn sec" href={`/${lang}/book`}>{t.again}</Link></div><p className="soft small">{t.ownerLogin}</p></div>}
  </div></section>;
}
