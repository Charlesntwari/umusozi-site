'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/site';
import { Logo } from './bits';
import { useSite } from './Content';
import { Flag } from './icons';

export function Header({ lang }: { lang: Lang }) {
  const { t, info } = useSite(), path = usePathname(), home = path === `/${lang}`, other = lang === 'en' ? 'fr' : 'en';
  const bar = useRef<HTMLElement>(null), [over, setOver] = useState(true);

  // Over the big photo the header is clear. Past it, it turns solid.
  useEffect(() => {
    const look = () => {
      const h = bar.current!.offsetHeight, hero = document.querySelector('.hero');
      document.documentElement.style.setProperty('--hh', h + 'px');
      setOver(!!hero && hero.getBoundingClientRect().bottom > h + 60);
    };
    look();
    addEventListener('scroll', look, { passive: true }); addEventListener('resize', look);
    return () => { removeEventListener('scroll', look); removeEventListener('resize', look); };
  }, [path]);

  return <header ref={bar} className={home && over ? 'over' : ''}>
    <Logo href={`/${lang}`} name={info.name} />
    <nav aria-label={t.menu}>{(['rooms', 'location', 'stay'] as const).map(x => <Link key={x} href={`/${lang}/${x}`} aria-current={path === `/${lang}/${x}` ? 'page' : undefined}>{t[x]}</Link>)}</nav>
    {/* A plain link keeps the dates that are in the address. */}
    <a className="btn lang" href={path.replace(/^\/\w+/, '/' + other)} lang={other} aria-label={other === 'fr' ? 'Français' : 'English'} onClick={e => { e.currentTarget.href = location.pathname.replace(/^\/\w+/, '/' + other) + location.search; }}><Flag lang={other} />{other.toUpperCase()}</a>
    <Link className="btn pri" href={`/${lang}/book`}>{t.check}</Link>
  </header>;
}
