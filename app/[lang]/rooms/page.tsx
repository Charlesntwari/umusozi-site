import type { Metadata } from 'next';
import Link from 'next/link';
import { Photo, Plain, guestsText } from '@/components/bits';
import { Motion } from '@/components/Motion';
import { money } from '@/lib/format';
import { pageLang } from '@/lib/page';
import { SITE } from '@/lib/site';

export const generateMetadata = async ({ params }: PageProps<'/[lang]/rooms'>): Promise<Metadata> => ({ title: (await pageLang(params)).t.rooms });
export default async function Rooms({ params }: PageProps<'/[lang]/rooms'>) {
  const { lang, t, c } = await pageLang(params);
  return <><section className="band"><div className="head"><h1 className="big">{t.rooms}</h1><p>{t.roomsP}</p>{SITE.demo && <p className="soft small">{t.stock}</p>}</div>
    {c.rooms.map((r, i) => <article key={r.id} className="wide zoom"><div className="duo"><Photo p={c.photos[r.id]} lang={lang} first={!i} /><Photo p={c.photos[r.id + '2']} lang={lang} sizes="25vw" /></div><div className="stack"><h2>{r.name[lang]}</h2><p>{r.text[lang]}</p><p><b>{r.bed[lang]}, {r.size} m²</b>. {t.upto} {guestsText(r.max, t)}.</p><Plain items={r.has[lang]} cols />
      <div className="row ask-price"><span><span className="soft">{t.from}</span> <span className="price">{money(r.price, lang)}</span> <span className="soft">{t.per}</span></span><Link className="btn pri" href={`/${lang}/book?room=${r.id}`}>{t.dates}</Link></div></div></article>)}
  </section><Motion /></>;
}
