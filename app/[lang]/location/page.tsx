import type { Metadata } from 'next';
import { Photo } from '@/components/bits';
import { Motion } from '@/components/Motion';
import { pageLang } from '@/lib/page';
import { SITE } from '@/lib/site';

export const generateMetadata = async ({ params }: PageProps<'/[lang]/location'>): Promise<Metadata> => ({ title: (await pageLang(params)).t.location });
export default async function Location({ params }: PageProps<'/[lang]/location'>) {
  const { lang, t, c } = await pageLang(params);
  return <><section className="band deep"><h1 className="big">{t.locH}</h1>
    <div className="trip"><i className="car" aria-hidden="true" /><div><b>{t.about} {c.info.airportMin} {t.min}</b></div><div><b>{t.about} {c.info.cityMin} {t.min}</b></div><span>{t.air}</span><span>{c.info.name}</span><span>{t.city}</span></div>
    <div className="stack"><p>{t.locP}</p>{SITE.demo && <p className="small">{t.locN}</p>}<div><a className="btn sec" target="_blank" rel="noopener" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.info.area)}`}>{t.map}</a></div></div></section>
    <div className="vista" data-p><Photo p={c.photos.view} lang={lang} sizes="100vw" /></div>
    <section className="band"><div className="head"><h2>{t.nearH}</h2></div><ul className="near">{c.nearby.filter(n => n.name).map(n => <li key={n.name}><h3>{n.name}</h3><p>{n.about[lang]}</p></li>)}</ul></section><Motion /></>;
}
