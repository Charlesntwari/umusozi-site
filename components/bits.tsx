import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Lang, Photo as Picture, Room } from '@/lib/site';
import type { Text } from '@/lib/text';
import { count, money } from '@/lib/format';
import { Icon } from './icons';

export function Photo({ p, lang, className = 'art', sizes = '(max-width: 760px) 100vw, 50vw', decor, first }: { p?: Picture; lang: Lang; className?: string; sizes?: string; decor?: boolean; first?: boolean }) {
  return p ? <Image className={className} src={p.src} alt={decor ? '' : p.alt[lang]} width={1600} height={1067} sizes={sizes} preload={first} /> : null;
}
/** What a room has, each with its icon. */
export const Plain = ({ items, cols }: { items: string[]; cols?: boolean }) => <ul className={`plain ${cols ? 'cols' : ''}`}>{items.map(x => <li key={x}><Icon text={x} />{x}</li>)}</ul>;
export const nightsText = (n: number, t: Text) => count(n, t.night, t.nights);
export const guestsText = (n: number, t: Text) => count(n, t.guest1, t.guestN);
export const roomsText = (n: number, t: Text) => count(n, t.room1, t.roomN);

/** Splits a heading into letters that grow into place. Screen readers get the whole heading. */
export function Letters({ text }: { text: string }) {
  let n = 0;
  return <><span className="sr">{text}</span><span aria-hidden="true">{text.split(' ').map((w, i) => (
    <span key={i}>{i > 0 && ' '}<span className="wd">{[...w].map((c, j) => <i key={j} style={{ '--i': n++ } as React.CSSProperties}>{c}</i>)}</span></span>
  ))}</span></>;
}
/** Wraps each word so it can light up as the reader scrolls. */
export const Words = ({ text }: { text: string }) => <>{text.split(/(\s+)/).map((w, i) => (w.trim() ? <i key={i} className="w">{w}</i> : w))}</>;

export const RoomInfo = ({ room: r, lang, t }: { room: Room; lang: Lang; t: Text }) => <>
  {r.text[lang] && <p>{r.text[lang]}</p>}<p>{r.bed[lang] && `${r.bed[lang]}. `}{t.upto} {guestsText(r.max, t)}.</p>
  <p><span className="price">{money(r.price, lang)}</span> {t.per}</p>
  <div><Link className="btn dot" href={`/${lang}/book?room=${r.id}`}>{t.dates}</Link></div>
</>;
export function Split({ p, small, lang, title, text, action, to, flip }: { p?: Picture; small?: Picture; lang: Lang; title: string; text: string; action: string; to: string; flip?: boolean }) {
  return <section className={`split ${flip ? 'flip' : ''}`}>
    <div className="pics" data-p><Photo p={p} lang={lang} />{small && <div className="inset"><Photo p={small} lang={lang} sizes="20vw" /></div>}</div>
    <div className="txt2"><h2 className="grow"><Letters text={title} /></h2>{text && <p>{text}</p>}{action && <div><Link className="btn dot" href={`/${lang}/${to}`}>{action}</Link></div>}</div>
  </section>;
}
export const Logo = ({ href, name, children }: { href: string; name: string; children?: ReactNode }) => <Link className="logo" href={href}>
  <svg width="34" height="26" viewBox="0 0 34 26" aria-hidden="true"><path fill="var(--mark)" d="M0 26 12 4l7 13 4-6 11 15z" /></svg><span>{name.split(' ')[0]}<i style={{ fontStyle: 'normal' }}> {name.split(' ').slice(1).join(' ')}</i></span>{children}
</Link>;
const RIDGES = ['M0 96C160 40 280 30 420 84S700 150 860 78 1180 20 1440 88V200H0Z', 'M0 130C200 150 300 90 480 108S800 170 980 120 1290 90 1440 128V200H0Z', 'M0 176C240 130 420 190 700 168S1160 130 1440 172V200H0Z'];
/** Terraced hills. The front one has the footer's colour, so the page ends in a hillside. */
export const Ridge = () => <svg className="ridge" viewBox="0 0 1440 200" preserveAspectRatio="none" aria-hidden="true">{RIDGES.map((d, i) => <g key={d} className={`r${i + 1}`}>
  <path d={d} />{i < 2 && [12, 25, 39, 54].map(y => <path key={y} className="terrace" d={d.split('V')[0]} transform={`translate(0 ${y})`} />)}</g>)}</svg>;
export const Facilities = ({ items }: { items: string[] }) => <ul className="fac">{items.map(x => x && <li key={x}><Icon text={x} size={28} />{x}</li>)}</ul>;
export const Steps = ({ t, at }: { t: Text; at: number }) => <ol className="steps">{t.steps.map((s, i) => <li key={s} className={i < at ? 'on' : ''} aria-current={i === at - 1 ? 'step' : undefined}>{s}</li>)}</ol>;
