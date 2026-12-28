import type { Metadata } from 'next';
import Link from 'next/link';
import { Photo, Plain, guestsText } from '@/components/bits';
import { Gallery } from '@/components/Gallery';
import { Motion } from '@/components/Motion';
import { money } from '@/lib/format';
import { pageLang } from '@/lib/page';
import { SITE, offered, roomPhotos } from '@/lib/site';

export const generateMetadata = async ({ params }: PageProps<'/[lang]/rooms'>): Promise<Metadata> => ({ title: (await pageLang(params)).t.rooms });
export default async function Rooms({ params }: PageProps<'/[lang]/rooms'>) {
  const { lang, t, c } = await pageLang(params);
  return <><section className="band"><div className="head"><h1 className="big">{t.rooms}</h1>{t.roomsP && <p>{t.roomsP}</p>}{SITE.demo && <p className="soft small">{t.stock}</p>}</div>
    {offered(c.rooms).map((r, i) => <article key={r.id} className="wide zoom"><Gallery photos={roomPhotos(c.photos, r.id)} name={r.name[lang]} lang={lang}><Photo p={c.photos[r.id]} lang={lang} first={!i} /><Photo p={c.photos[r.id + '2']} lang={lang} sizes="25vw" /></Gallery><div className="stack"><h2>{r.name[lang]}</h2>{r.text[lang] && <p>{r.text[lang]}</p>}<p>{(r.bed[lang] || r.size > 0) && <><b>{[r.bed[lang], r.size && `${r.size} m²`].filter(Boolean).join(', ')}</b>. </>}{t.upto} {guestsText(r.max, t)}.</p>{r.has[lang].length > 0 && <Plain items={r.has[lang]} cols />}
      <div className="row ask-price"><span><span className="soft">{t.from}</span> <span className="price">{money(r.price, lang)}</span> <span className="soft">{t.per}</span></span><Link className="btn pri" href={`/${lang}/book?room=${r.id}`}>{t.dates}</Link></div></div></article>)}
  </section><Motion /></>;
}
