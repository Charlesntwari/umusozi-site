import type { Metadata } from 'next';
import { Facilities, Photo } from '@/components/bits';
import { Motion } from '@/components/Motion';
import { pageLang } from '@/lib/page';
import { SITE } from '@/lib/site';

export const generateMetadata = async ({ params }: PageProps<'/[lang]/stay'>): Promise<Metadata> => ({ title: (await pageLang(params)).t.stay });
export default async function Stay({ params }: PageProps<'/[lang]/stay'>) {
  const { lang, t, c } = await pageLang(params), on = (part: string) => !c.off.includes(`part.${part}`), facts = t.facts.filter(([a]) => a);
  return <><section className="band"><div className="head"><h1 className="big">{t.stayH}</h1></div>{on('facts') && facts.length > 0 && <dl className="facts">{facts.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}</section>
    {on('fac') && <section className="split"><div className="pics" data-p><Photo p={c.photos.house} lang={lang} /></div><div className="txt2"><h2>{t.facH}</h2><Facilities items={t.fac} /></div></section>}
    {on('about') && <section className="band tint two"><h2>{t.aboutH}</h2><div className="stack">{t.aboutP.filter(Boolean).map(p => <p key={p}>{p}</p>)}{SITE.demo && <p className="soft small">{t.aboutN}</p>}</div></section>}<Motion /></>;
}
