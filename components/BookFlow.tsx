'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { nightCount } from '@/lib/dates';
import { day, money, party, roomName } from '@/lib/format';
import { contactProblems, dateProblem, momoNumber, type Field, type PayMode, type Stay } from '@/lib/rules';
import { SITE, type Lang } from '@/lib/site';
import { Photo, Plain, Steps, guestsText, nightsText, roomsText } from './bits';
import { useSite } from './Content';
import { Dates } from './Dates';
import { EMPTY, loadDraft, saveDraft, type Draft } from './draft';

type Free = Record<string, number>;
type Step = 1 | 2 | 3;
type Notice = 'newPrice' | 'gone' | 'busy' | 'offline' | 'roomBad';
interface Props { lang: Lang; start: Stay; startRoom: string | null; startStep: Step; startFree: Free | null; mode: PayMode }

export function BookFlow({ lang, start, startRoom, startStep, startFree, mode }: Props) {
  const { t, rooms, photos, preview, off } = useSite(), asks = (what: string) => !off.includes(`ask.${what}`), router = useRouter();
  const [step, setStep] = useState<Step>(1), [stay, setStay] = useState(start), [roomId, setRoom] = useState(startRoom);
  const [free, setFree] = useState(startFree), [draft, setDraft] = useState<Draft>(EMPTY), [bad, setBad] = useState<Field[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null), [sending, setSending] = useState(false);
  const title = useRef<HTMLHeadingElement>(null), opened = useRef(false);
  const problem = dateProblem(stay.in, stay.out), room = rooms.find(r => r.id === roomId), n = problem ? 0 : nightCount(stay.in, stay.out);
  const total = (room?.price ?? 0) * n * stay.rooms, deposit = Math.round(total * SITE.depositRate), payNow = draft.pay === 'now' && mode !== 'off';

  // Bring back what the guest typed before a language change or a payment that failed.
  useEffect(() => {
    const d = loadDraft();
    if (mode !== 'simulated') d.net = 'mtn';
    setDraft(d);
    if (startStep > 1 && startRoom) setStep(contactProblems(d, off).length ? 2 : startStep);
  }, [mode, startRoom, startStep]);

  const edit = (change: Partial<Draft>) => { const d = { ...draft, ...change }; setDraft(d); saveDraft(d); setBad([]); };
  const go = (to: Step, why: Notice | null = null) => { setStep(to); setNotice(why); setBad([]); };
  useEffect(() => {
    if (opened.current) { scrollTo(0, 0); title.current?.focus({ preventScroll: true }); }
    opened.current = true;
  }, [step]);
  // Move to the first field that needs fixing.
  useEffect(() => { if (bad[0]) document.getElementById('b' + bad[0])?.focus(); }, [bad]);

  useEffect(() => {
    if (dateProblem(stay.in, stay.out)) return;
    const stop = new AbortController();
    fetch(`/api/availability?in=${stay.in}&out=${stay.out}`, { signal: stop.signal })
      .then(async r => { if (!r.ok) throw new Error(String(r.status)); setFree(((await r.json()) as { free: Free }).free); setNotice(x => (x === 'offline' ? null : x)); })
      .catch(() => { if (!stop.signal.aborted) { setFree(null); setNotice('offline'); } });
    return () => stop.abort();
  }, [stay.in, stay.out, notice === 'gone']);

  const address = (s: Stay, room: string | null) => history.replaceState(null, '', `?${new URLSearchParams({ ...(room && { room }), in: s.in, out: s.out, guests: String(s.guests), children: String(s.children), rooms: String(s.rooms) })}`);
  const changeStay = (s: Stay) => {
    if (s.in !== stay.in || s.out !== stay.out) setFree(null);
    setStay(s); setNotice(null);
    if (!dateProblem(s.in, s.out)) address(s, roomId);
  };
  const pick = (id: string) => { setRoom(id); address(stay, id); go(2); };
  const details = (e: FormEvent) => { e.preventDefault(); const errors = contactProblems(draft, off); if (errors.length) setBad(errors); else go(3); };

  async function send(e: FormEvent) {
    e.preventDefault();
    if (sending || preview) return;
    if (payNow && !momoNumber(draft.momo, draft.net)) return setBad(['momo']);
    setSending(true); setNotice(null);
    try {
      const res = await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...draft, ...stay, pay: payNow ? 'now' : 'later', room: roomId, lang, seen: total }) });
      const body = (await res.json().catch(() => ({}))) as { key?: string; errors?: Field[]; why?: 'gone' | 'busy' | 'newPrice' };
      if (body.key) return router.push(`/${lang}/booking/${body.key}`);
      if (body.why === 'gone') { setRoom(null); go(1, 'gone'); }
      else if (body.why === 'busy') setNotice('busy');
      else if (body.why === 'newPrice') { setNotice('newPrice'); router.refresh(); }
      else if (body.errors?.includes('momo')) setBad(['momo']);
      else if (body.errors?.some(x => x === 'dates' || x === 'room')) go(1, 'roomBad');
      else if (body.errors) { go(2); setBad(body.errors); router.refresh(); } // the owner may have changed what the form asks
      else setNotice('offline');
    } catch { setNotice('offline'); }
    setSending(false);
  }

  const says: Record<Field, string> = { name: t.eName, phone: t.ePhone, email: t.eEmail, momo: draft.net === 'mtn' ? t.eMtn : t.eAir, dates: t.bad, room: t.roomBad };
  const field = (k: 'name' | 'phone' | 'email' | 'momo', label: string, more: InputHTMLAttributes<HTMLInputElement>) => <label>{label}
    <input id={'b' + k} value={draft[k]} onChange={e => edit({ [k]: e.target.value })} aria-invalid={bad.includes(k)} aria-describedby={'e' + k} {...more} />
    <span className="err" id={'e' + k}>{bad.includes(k) ? says[k] : ''}</span></label>;
  const option = (name: 'pay' | 'net', value: string, label: string, text: string) => <label className="opt">
    <input type="radio" name={name} value={value} checked={draft[name] === value} onChange={() => edit({ [name]: value })} /><span><b>{label}</b>{text}</span></label>;
  const message = <p className="err" role="alert">{notice ? t[notice] : ''}</p>;

  if (step === 1 || !room || problem) return <section className="band"><Steps t={t} at={1} /><div className="stack" key="1">
    <h1 ref={title} tabIndex={-1}>{t.b1}</h1>{t.roomsP && <p>{t.roomsP}</p>}{message}
    <div className="dates"><Dates lang={lang} stay={stay} change={changeStay} /></div>
    <div className={problem ? '' : 'picks'} aria-busy={!free}>{problem ? <p className="err" role="alert">{t[problem]}</p> : rooms.map(r => {
      const small = r.max * stay.rooms < stay.guests, left = free?.[r.id], no = small || (left !== undefined && left < stay.rooms);
      return <div key={r.id} className={`pick ${no ? 'no' : ''}`}><div className="pick-top"><Photo p={photos[r.id]} lang={lang} sizes="(max-width: 700px) 100vw, 400px" />
          <p className="stock">{small ? `${t.small} ${r.max * stay.rooms}` : left === undefined ? '…' : left ? `${left} ${t.left}` : t.sold}</p></div>
        <div className="pick-in"><h3>{r.name[lang]}</h3><p className="soft">{[r.bed[lang], guestsText(r.max, t), r.size > 0 && `${r.size} m²`].filter(Boolean).join(' · ')}</p>
          {r.has[lang].length > 0 && <Plain items={r.has[lang].slice(0, 4)} />}</div>
        <div className="pick-end"><span><b className="price">{money(r.price * n * stay.rooms, lang)}</b><br /><span className="soft small">{nightsText(n, t)}{stay.rooms > 1 && `, ${roomsText(stay.rooms, t)}`}</span></span>
          {!no && <button type="button" disabled={!left} className="pri" onClick={() => pick(r.id)} aria-label={`${t.choose} ${r.name[lang]}`}>{t.choose}</button>}</div></div>;
    })}</div></div></section>;

  let form: ReactNode;
  if (step === 2) form = <>
    {SITE.demo && <><p className="soft small">{t.noreal}</p><div><button type="button" className="sec" onClick={() => edit({ name: 'Alex Sample', phone: '+250 780 000 000', email: 'alex@example.com', note: lang === 'fr' ? 'Arrivée vers 19 h' : 'Arriving around 7 PM', pickup: true, momo: draft.net === 'mtn' ? '078 000 0000' : '072 000 0000' })}>{t.sample}</button></div></>}
    <form className="stack" onSubmit={details} noValidate>
      {field('name', t.name, { autoComplete: 'name' })}
      <div className={asks('email') ? 'two' : 'stack'} style={{ gap: 14 }}>{field('phone', t.phone, { type: 'tel', autoComplete: 'tel' })}{asks('email') && field('email', t.email + (asks('must') ? '' : lang === 'fr' ? ' (facultatif)' : ' (optional)'), { type: 'email', autoComplete: 'email' })}</div>
      {asks('note') && <label>{t.req}<textarea rows={2} maxLength={1000} placeholder={t.reqPh} value={draft.note} onChange={e => edit({ note: e.target.value })} /></label>}
      {asks('pickup') && <label className="chk"><input type="checkbox" checked={draft.pickup} onChange={e => edit({ pickup: e.target.checked })} />{t.pickup}</label>}
      <div className="row"><button className="pri">{t.cont}</button><button type="button" className="txt" onClick={() => go(1)}>{t.back}</button></div>
    </form></>;
  else form = <form className="stack" onSubmit={send} noValidate>{message}
    {mode !== 'off' && <fieldset><legend className="sr">{t.b3}</legend>{option('pay', 'now', `${t.depNow}: ${money(deposit, lang)}`, t.depNowP)}{option('pay', 'later', t.later, t.laterP)}</fieldset>}
    {mode === 'off' && <p>{t.laterP}</p>}
    {payNow && <>
      {mode === 'simulated' && <fieldset><legend>{t.with}</legend><div className="two" style={{ gap: 12 }}>{option('net', 'mtn', 'MTN MoMo', '078, 079')}{option('net', 'airtel', 'Airtel Money', '072, 073')}</div></fieldset>}
      {field('momo', t.momoNo + (mode === 'simulated' ? '' : ' (MTN)'), { type: 'tel', inputMode: 'tel', placeholder: draft.net === 'mtn' ? '078 000 0000' : '072 000 0000' })}
      {mode !== 'live' && <p className="soft small">{mode === 'test' ? t.test : t.sim}</p>}</>}
    {preview && <p className="err">Booking is off while you preview the site.</p>}
    <div className="row"><button className="pri" disabled={sending || preview}>{sending ? t.sending : payNow ? `${t.payBtn} ${money(deposit, lang)}` : t.sendBtn}</button><button type="button" className="txt" onClick={() => go(2)}>{t.back}</button></div>
  </form>;

  return <section className="band"><Steps t={t} at={step} /><div className="book" key={step}>
    <div className="stack"><h1 ref={title} tabIndex={-1}>{step === 2 ? t.b2 : t.b3}</h1>{form}</div>
    <aside className="sum"><Photo p={photos[room.id]} lang={lang} sizes="320px" /><h3>{roomName(room.name[lang], stay.rooms)}</h3><p>{day(stay.in, lang)} – {day(stay.out, lang)}<br />{nightsText(n, t)}, {party(stay, t)}</p>
      <dl><dt>{t.total}</dt><dd className="price">{money(total, lang)}</dd></dl><button type="button" className="txt" onClick={() => go(1)}>{t.change}</button></aside>
  </div></section>;
}
