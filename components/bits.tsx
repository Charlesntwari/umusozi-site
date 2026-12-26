import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PHOTOS, type Lang, type Room } from '@/lib/site';
import { T, type Text } from '@/lib/text';
import { count, money } from '@/lib/format';

export function Photo({ id, lang, className = 'art', sizes = '(max-width: 760px) 100vw, 50vw', decor, first }: { id: string; lang: Lang; className?: string; sizes?: string; decor?: boolean; first?: boolean }) {
  const p = PHOTOS[id];
  return p ? <Image className={className} src={p.src} alt={decor ? '' : p.alt[lang]} width={1600} height={1067} sizes={sizes} preload={first} /> : null;
}
export const Plain = ({ items, cols }: { items: string[]; cols?: boolean }) => <ul className={`plain ${cols ? 'cols' : ''}`}>{items.map(x => <li key={x}>{x}</li>)}</ul>;
export const nightsText = (n: number, l: Lang) => count(n, T[l].night, T[l].nights);
export const guestsText = (n: number, l: Lang) => count(n, T[l].guest1, T[l].guestN);

/** Splits a heading into letters that grow into place. Screen readers get the whole heading. */
export function Letters({ text }: { text: string }) {
  let n = 0;
  return <><span className="sr">{text}</span><span aria-hidden="true">{text.split(' ').map((w, i) => (
    <span key={i}>{i > 0 && ' '}<span className="wd">{[...w].map((c, j) => <i key={j} style={{ '--i': n++ } as React.CSSProperties}>{c}</i>)}</span></span>
  ))}</span></>;
}
/** Wraps each word so it can light up as the reader scrolls. */
export const Words = ({ text }: { text: string }) => <>{text.split(/(\s+)/).map((w, i) => (w.trim() ? <i key={i} className="w">{w}</i> : w))}</>;

export const RoomInfo = ({ room: r, lang }: { room: Room; lang: Lang }) => <>
  <p>{r.text[lang]}</p><p>{r.bed[lang]}. {T[lang].upto} {guestsText(r.max, lang)}.</p>
  <p><span className="price">{money(r.price, lang)}</span> {T[lang].per}</p>
  <div><Link className="btn dot" href={`/${lang}/book?room=${r.id}`}>{T[lang].dates}</Link></div>
</>;
export function Split({ id, lang, title, text, action, to, flip }: { id: string; lang: Lang; title: string; text: string; action: string; to: string; flip?: boolean }) {
  return <section className={`split ${flip ? 'flip' : ''}`}>
    <div className="pics" data-p><Photo id={id} lang={lang} /><div className="inset"><Photo id={id + 'Small'} lang={lang} sizes="20vw" /></div></div>
    <div className="txt2"><h2 className="grow"><Letters text={title} /></h2><p>{text}</p><div><Link className="btn dot" href={`/${lang}/${to}`}>{action}</Link></div></div>
  </section>;
}
export const Logo = ({ href, children }: { href: string; children?: ReactNode }) => <Link className="logo" href={href}>
  <svg width="34" height="26" viewBox="0 0 34 26" aria-hidden="true"><path fill="var(--mark)" d="M0 26 12 4l7 13 4-6 11 15z" /></svg><span>Umusozi<i style={{ fontStyle: 'normal' }}> Guesthouse</i></span>{children}
</Link>;
export const Steps = ({ t, at }: { t: Text; at: number }) => <ol className="steps">{t.steps.map((s, i) => <li key={s} className={i < at ? 'on' : ''} aria-current={i === at - 1 ? 'step' : undefined}>{s}</li>)}</ol>;
