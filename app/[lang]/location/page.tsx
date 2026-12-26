import type { Metadata } from 'next';
import { Motion } from '@/components/Motion';
import { pageLang } from '@/lib/page';
import { NEARBY, SITE } from '@/lib/site';

export const generateMetadata = async ({ params }: PageProps<'/[lang]/location'>): Promise<Metadata> => ({ title: (await pageLang(params)).t.location });
export default async function Location({ params }: PageProps<'/[lang]/location'>) {
  const { lang, t } = await pageLang(params);
  return <><section className="band deep"><h1>{t.locH}</h1>
    <div className="trip"><i className="car" aria-hidden="true" /><div><b>{t.about} 25 {t.min}</b></div><div><b>{t.about} 10 {t.min}</b></div><span>{t.air}</span><span>{SITE.name}</span><span>{t.city}</span></div>
    <div className="stack"><p>{t.locP}</p>{SITE.demo && <p className="small">{t.locN}</p>}<div><a className="btn sec" target="_blank" rel="noopener" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE.area)}`}>{t.map}</a></div></div></section>
    <section className="band"><div className="head"><h2>{t.nearH}</h2></div><div className="two">{NEARBY.map(n => <div key={n.name} className="stack"><h3>{n.name}</h3><p>{n.about[lang]}</p></div>)}</div></section><Motion /></>;
}
