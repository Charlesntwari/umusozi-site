'use client';
import { useEffect, useState } from 'react';
import { addDays, isDate, today } from '@/lib/dates';
import { usualStay, type Stay } from '@/lib/rules';
import type { Lang } from '@/lib/site';
import { T } from '@/lib/text';


export function Dates({ lang, stay, change }: { lang: Lang; stay: Stay; change: (s: Stay) => void }) {
  const t = T[lang];
  const arrive = (d: string) => change({ ...stay, in: d, out: isDate(d) && stay.out <= d ? addDays(d, 1) : stay.out });
  return <>
    <label>{t.in}<input type="date" name="in" min={today()} value={stay.in} onChange={e => arrive(e.target.value)} suppressHydrationWarning /></label>
    <label>{t.out}<input type="date" name="out" min={addDays(today(), 1)} value={stay.out} onChange={e => change({ ...stay, out: e.target.value })} suppressHydrationWarning /></label>
    <label>{t.guests}<select name="guests" value={stay.guests} onChange={e => change({ ...stay, guests: +e.target.value })}>{[1, 2, 3, 4].map(n => <option key={n}>{n}</option>)}</select></label>
  </>;
}
/** The booking bar on the home page. It is an ordinary form, so it also works before the scripts load. */
export function Find({ lang, start }: { lang: Lang; start: Stay }) {
  const [stay, change] = useState(start);
  // The page may have been saved yesterday, so check its dates against today.
  useEffect(() => { if (start.in !== usualStay().in) change(usualStay()); }, [start.in]);
  return <form className="find" action={`/${lang}/book`}><Dates lang={lang} stay={stay} change={change} /><button className="pri">{T[lang].check}</button></form>;
}
