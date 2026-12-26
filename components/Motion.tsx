'use client';
import { useEffect } from 'react';

const REVEAL = '.head,.three>*,.wide,.two>*,.txt2>*,.end>*';
/** Scroll-led effects: things that rise into view, the active room, words that light up, drifting photos and type. */
export function Motion() {
  useEffect(() => {
    const main = document.getElementById('main')!, still = matchMedia('(prefers-reduced-motion: reduce)').matches, watching: IntersectionObserver[] = [];

    const rooms = document.querySelector<HTMLElement>('.rms');
    if (rooms) {
      const o = new IntersectionObserver(es => {
        const id = (es.find(e => e.isIntersecting)?.target as HTMLElement | undefined)?.dataset.r;
        if (!id) return;
        rooms.dataset.on = id;
        rooms.querySelectorAll<HTMLElement>('li').forEach(l => l.classList.toggle('on', l.dataset.r === id));
      }, { rootMargin: '-45% 0px -54% 0px' });
      rooms.querySelectorAll('article').forEach(a => o.observe(a));
      watching.push(o);
    }
    if (still) return () => watching.forEach(o => o.disconnect());

    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('pre'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    watching.push(seen);
    main.querySelectorAll<HTMLElement>(REVEAL).forEach(el => {
      if (el.getBoundingClientRect().top <= innerHeight * .92) return;
      el.style.setProperty('--n', String([...el.parentNode!.children].indexOf(el) % 4));
      el.classList.add('pre', 'rise');
      seen.observe(el);
    });

    let queued = 0;
    const move = () => {
      queued = 0;
      main.querySelectorAll<HTMLElement>('[data-p]').forEach(el => {
        const r = el.getBoundingClientRect(), h = innerHeight;
        if (r.bottom < -200 || r.top > h + 200) return;
        const p = Math.min(1, Math.max(0, (h - r.top) / (h + r.height)));
        el.style.setProperty('--p', p.toFixed(4));
        if ('words' in el.dataset) { const w = el.querySelectorAll('.w'), lit = (p - .22) / .3 * w.length; w.forEach((x, i) => x.classList.toggle('dim', i > lit)); }
      });
    };
    const ask = () => { queued ||= requestAnimationFrame(move); };
    move();
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
    return () => { cancelAnimationFrame(queued); removeEventListener('scroll', ask); removeEventListener('resize', ask); watching.forEach(o => o.disconnect()); };
  }, []);
  return null;
}
