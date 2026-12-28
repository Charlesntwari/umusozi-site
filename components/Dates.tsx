'use client';
import { useEffect, useRef, useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { enGB, fr } from 'react-day-picker/locale';
import { addDays, isDate, today } from '@/lib/dates';
import { day } from '@/lib/format';
import { MAX_NIGHTS, dateProblem, usualStay, type Stay } from '@/lib/rules';
import type { Lang } from '@/lib/site';
import { useSite } from './Content';
import { Party } from './Party';
import { openAt } from './place';

// The calendar works with the visitor's local dates, the rest of the site with YYYY-MM-DD text.
const toDate = (d: string) => { const [y, m, n] = d.split('-').map(Number); return new Date(y!, m! - 1, n); };
const toText = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
type End = 'in' | 'out';

export function Dates({ lang, stay, change }: { lang: Lang; stay: Stay; change: (s: Stay) => void }) {
  const { t } = useSite(), [picking, setPicking] = useState<End | null>(null), [months, setMonths] = useState(1);
  const box = useRef<HTMLDialogElement>(null), from = useRef<HTMLButtonElement>(null);
  const start = isDate(stay.in) ? stay.in : today(), end = isDate(stay.out) ? stay.out : addDays(start, 1);

  const open = (which: End, field: HTMLButtonElement) => { from.current = field; setMonths(innerWidth > 760 ? 2 : 1); setPicking(which); };
  useEffect(() => {
    const d = box.current!, f = from.current;
    if (picking && f && !d.open) openAt(d, f);
  }, [picking]);

  const pick = (d: string) => {
    if (picking === 'out' && d > start) { change({ ...stay, out: d }); return box.current!.close(); }
    change({ ...stay, in: d, out: dateProblem(d, end) ? addDays(d, 1) : end });
    setPicking('out');
  };
  const field = (which: End, label: string, value: string) => <button type="button" className="when" aria-haspopup="dialog" onClick={e => open(which, e.currentTarget)}>
    <span>{label}</span><b suppressHydrationWarning>{day(value, lang)}</b></button>;

  return <>
    <div className="cell">{field('in', t.in, start)}<input type="hidden" name="in" value={stay.in} suppressHydrationWarning />
      <dialog ref={box} className="cal" aria-label={`${t.in}, ${t.out}`} onClose={() => setPicking(null)} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {picking && <div className="cal-in"><p className="ends" aria-live="polite"><span className={picking === 'in' ? 'on' : ''}>{t.in}<b>{day(start, lang)}</b></span><span className={picking === 'out' ? 'on' : ''}>{t.out}<b>{day(end, lang)}</b></span></p>
          <DayPicker mode="range" autoFocus lang={lang} locale={lang === 'fr' ? fr : enGB} numberOfMonths={months} today={toDate(today())} startMonth={toDate(today())} defaultMonth={toDate(start)}
            selected={{ from: toDate(start), to: toDate(end) }} onSelect={(_, clicked) => pick(toText(clicked))}
            disabled={[{ before: toDate(today()) }, ...(picking === 'out' ? [{ after: toDate(addDays(start, MAX_NIGHTS)) }] : [])]} />
          <button type="button" className="txt" onClick={() => box.current!.close()}>{t.close}</button></div>}
      </dialog></div>
    <div className="cell">{field('out', t.out, end)}<input type="hidden" name="out" value={stay.out} suppressHydrationWarning /></div>
    <Party stay={stay} change={change} />
  </>;
}
/** The booking bar on the home page. It is an ordinary form, so before the scripts load it still sends the usual dates. */
export function Find({ lang, start }: { lang: Lang; start: Stay }) {
  const { t } = useSite(), [stay, change] = useState(start);
  // The page may have been left open since yesterday, so check its dates against today.
  useEffect(() => { if (start.in !== usualStay().in) change(usualStay()); }, [start.in]);
  return <form className="find" action={`/${lang}/book`}><Dates lang={lang} stay={stay} change={change} /><button className="pri">{t.check}</button></form>;
}
