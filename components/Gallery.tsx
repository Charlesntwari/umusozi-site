'use client';
import Image from 'next/image';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { Lang, Photo } from '@/lib/site';
import { useSite } from './Content';

const STAY = 4000; // milliseconds from one slide to the next
/** The photos of one room. The button, or a click on a photo, opens all of them in a window over the page. Guests swipe, use the arrows or pick a small one.
 *  Without `children` the photos slide by themselves, with arrows at the sides, and the photo itself opens the gallery. They wait while someone points at them, opens them, or can't see them. */
export function Gallery({ photos, name, lang, children }: { photos: Photo[]; name: string; lang: Lang; children?: ReactNode }) {
  const { t } = useSite(), many = photos.length > 1, [open, setOpen] = useState(false), [at, setAt] = useState(0);
  const box = useRef<HTMLDialogElement>(null), strip = useRef<HTMLDivElement>(null), thumbs = useRef<HTMLDivElement>(null), want = useRef(0);
  const auto = !children && photos.length > 1, stage = useRef<HTMLDivElement>(null), [slide, setSlide] = useState({ now: 0, last: -1, back: false }), [over, setOver] = useState(false), [focus, setFocus] = useState(false);
  const run = auto && !open && !over && !focus, count = photos.length;
  const step = (by: 1 | -1) => setSlide(s => ({ now: (s.now + by + count) % count, last: s.now, back: by < 0 }));

  useEffect(() => {
    const el = stage.current;
    if (!run || !el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const next = () => {
      // The next photo is already on the page. On a slow connection, wait for it.
      const img = el.querySelector<HTMLImageElement>('.next img');
      if (!document.hidden && (!img || img.complete)) step(1);
    };
    const seen = new IntersectionObserver(([e]) => { clearInterval(timer); timer = e!.isIntersecting ? setInterval(next, STAY) : undefined; }, { threshold: .35 });
    seen.observe(el);
    return () => { clearInterval(timer); seen.disconnect(); };
  }, [run, count, slide.now]); // a new photo, also one chosen with the arrows, gets its full time

  useEffect(() => {
    if (!open || box.current!.open) return;
    box.current!.showModal();
    const s = strip.current!;
    s.scrollTo({ left: want.current * s.clientWidth, behavior: 'instant' });
  }, [open]);
  // Keep the small photo in sight, without moving the page behind.
  useEffect(() => {
    const row = thumbs.current, one = row?.children[at] as HTMLElement | undefined;
    if (row && one) row.scrollTo({ left: one.offsetLeft - row.offsetLeft - (row.clientWidth - one.offsetWidth) / 2 });
  }, [at, open]);

  const go = (to: number) => {
    const s = strip.current!, i = (to + photos.length) % photos.length, far = Math.abs(i - want.current) > 1;
    want.current = i;
    s.scrollTo({ left: i * s.clientWidth, behavior: far || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  const keys = (e: KeyboardEvent) => {
    if (!many || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault(); go(want.current + (e.key === 'ArrowRight' ? 1 : -1));
  };
  const now = () => { const s = strip.current!; return Math.min(photos.length - 1, Math.max(0, Math.round(s.scrollLeft / (s.clientWidth || 1)))); };
  const show = () => { const i = auto ? slide.now : 0; want.current = i; setAt(i); setOver(false); setOpen(true); };
  const arrow = (d: string) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

  if (!photos.length) return null;
  const all = t.pics.replace('{n}', String(photos.length));
  return <div className={`gal ${many ? 'can' : ''}`}><div ref={stage} onPointerEnter={e => { if (e.pointerType === 'mouse') setOver(true); }} onPointerLeave={() => setOver(false)} onFocus={e => setFocus(e.target.matches(':focus-visible'))} onBlur={() => setFocus(false)}>
    {children ? <div className="duo" onClick={many ? show : undefined}>{children}</div> : <div className={`slides ${slide.back ? 'back' : ''}`}>{photos.map((p, i) => {
      const what = i === slide.now ? (slide.last < 0 ? 'now' : 'now in') : i === slide.last ? 'out' : i === (slide.now + 1) % count ? 'next' : i === (slide.now + count - 1) % count ? 'before' : '';
      return what && <div key={i} className={what} aria-hidden={i !== slide.now}><Image src={p.src} alt={p.alt[lang] || `${name}, ${i + 1}`} width={1600} height={1067} sizes="(max-width: 760px) 100vw, 50vw" /></div>;
    })}{auto && <p className="dots" aria-hidden="true">{photos.map((_, i) => <i key={i} className={i === slide.now ? 'on' : ''} />)}</p>}</div>}
    {many && <button type="button" className={children ? 'all' : 'whole'} onClick={show} aria-haspopup="dialog" aria-label={`${all}, ${name}`}>{children && <>{arrow('M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5')}{all}</>}</button>}
    {auto && <><button type="button" className="nudge left" aria-label={`${t.prevPic}, ${name}`} onClick={() => step(-1)}>{arrow('M15 5l-7 7 7 7')}</button><button type="button" className="nudge right" aria-label={`${t.nextPic}, ${name}`} onClick={() => step(1)}>{arrow('M9 5l7 7-7 7')}</button></>}</div>
    {open && <dialog ref={box} className="view" aria-label={name} onClose={() => setOpen(false)} onKeyDown={keys} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      {/* The window takes its colours from the photo that is open: a small copy, blurred. */}
      <div className="aura" aria-hidden="true">{photos.map((p, i) => <Image key={i} className={i === at ? 'on' : ''} src={p.src} alt="" width={168} height={116} sizes="84px" loading="eager" />)}</div>
      <div className="view-top"><div><h2>{name}</h2><p aria-live="polite">{at + 1} / {photos.length}</p></div><button type="button" className="shut" aria-label={t.close} onClick={() => box.current!.close()}>{arrow('M6 6l12 12M18 6L6 18')}</button></div>
      <div className="view-mid"><button type="button" className="turn prev" aria-label={t.prevPic} onClick={() => go(want.current - 1)}>{arrow('M15 5l-7 7 7 7')}</button>
        <div className="strip-in" ref={strip} tabIndex={-1} onScroll={() => setAt(now())} onScrollEnd={() => { want.current = now(); }}>
          {photos.map((p, i) => <figure key={i} aria-hidden={i !== at}><Image src={p.src} alt={p.alt[lang] || `${name}, ${i + 1}`} width={1600} height={1067} sizes="(max-width: 1100px) 94vw, 1040px" loading={Math.abs(i - at) < 2 ? 'eager' : 'lazy'} /><figcaption>{p.alt[lang]}</figcaption></figure>)}</div>
        <button type="button" className="turn next" aria-label={t.nextPic} onClick={() => go(want.current + 1)}>{arrow('M9 5l7 7-7 7')}</button></div>
      <div className="thumbs" ref={thumbs}>{photos.map((p, i) => <button key={i} type="button" aria-label={`${i + 1} / ${photos.length}`} aria-current={i === at || undefined} onClick={() => go(i)}><Image src={p.src} alt="" width={168} height={116} sizes="84px" /></button>)}</div>
    </dialog>}</div>;
}
