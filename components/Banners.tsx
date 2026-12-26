import Image from 'next/image';
import type { Banner } from '@/lib/content';
import type { Lang } from '@/lib/site';

const to = (b: Banner, lang: Lang) => (b.link.startsWith('/') ? { href: `/${lang}${b.link}` } : { href: b.link, target: '_blank', rel: 'noopener' });
/** A slim line above the menu, on every page. */
export const Strip = ({ b, lang }: { b: Banner; lang: Lang }) => <aside className="strip"><p>{b.text[lang]}{b.link && <> <a {...to(b, lang)}>{b.button[lang]}</a></>}</p></aside>;
/** A wide block on the home page. */
export const Large = ({ b, lang }: { b: Banner; lang: Lang }) => <section className={`promo ${b.photo ? '' : 'plainly'}`}>
  {b.photo && <Image src={b.photo} alt={b.alt[lang]} width={1600} height={1067} sizes="(max-width: 760px) 100vw, 50vw" className="art" />}
  <div><h2>{b.title[lang]}</h2><p>{b.text[lang]}</p>{b.link && <div><a className="btn pri" {...to(b, lang)}>{b.button[lang]}</a></div>}</div></section>;
