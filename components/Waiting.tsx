'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { money } from '@/lib/format';
import type { PayMode } from '@/lib/rules';
import type { Lang } from '@/lib/site';
import { useSite } from './Content';

/** Counts down the hold and watches for the payment. In the demo it also shows a pretend phone. */
export function Waiting({ lang, id, deposit, seconds, phone, mode }: { lang: Lang; id: string; deposit: number; seconds: number; phone: string; mode: PayMode }) {
  const { t } = useSite(), router = useRouter(), [left, setLeft] = useState(seconds), [busy, setBusy] = useState(false), [down, setDown] = useState(false);
  // Counted from the server's figure, so a phone with a wrong clock still shows the right time.
  useEffect(() => { const end = performance.now() + seconds * 1000, i = setInterval(() => setLeft(Math.max(0, Math.ceil((end - performance.now()) / 1000))), 500); return () => clearInterval(i); }, [seconds]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>, off = false;
    const ask = async () => {
      try {
        const r = await fetch(`/api/bookings/${id}`, { cache: 'no-store' });
        if (r.ok && ((await r.json()) as { status: string }).status !== 'held') router.refresh();
      } catch { /* offline for a moment: try again below */ }
      if (!off) timer = setTimeout(ask, 4000);
    };
    timer = setTimeout(ask, 4000);
    return () => { off = true; clearTimeout(timer); };
  }, [id, router]);
  const answer = async (ok: boolean) => {
    setBusy(true); setDown(false);
    try { const r = await fetch(`/api/bookings/${id}/simulate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ok }) }); if (!r.ok) throw new Error(String(r.status)); router.refresh(); }
    catch { setBusy(false); setDown(true); }
  };
  const [before, after] = t.phP.split('{a}');
  return <>
    <p>{t.wP} <b>{phone}</b>. {t.hold} <b id="clock">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b>.</p>
    {mode === 'simulated' ? <><p className="soft small">{t.sim}</p>{down && <p className="err" role="alert">{t.offline}</p>}
      <div className="phone"><div><div className="ask"><b>{t.phT}</b><p>{before}<b>{money(deposit, lang)}</b>{after}</p><p className="soft small">{t.pin}</p>
        <div className="two"><button type="button" className="sec" disabled={busy} onClick={() => answer(false)}>{t.decline}</button><button type="button" className="pri" disabled={busy} onClick={() => answer(true)}>{t.approve}</button></div></div></div></div></>
      : <><p>{t.wReal}</p>{mode === 'test' && <p className="soft small">{t.test}</p>}</>}
  </>;
}
