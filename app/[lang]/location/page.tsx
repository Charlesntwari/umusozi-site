import type { Metadata } from 'next';
import { Photo } from '@/components/bits';
import { Motion } from '@/components/Motion';
import { pageLang } from '@/lib/page';
import { SITE } from '@/lib/site';

export const generateMetadata = async ({ params }: PageProps<'/[lang]/location'>): Promise<Metadata> => ({ title: (await pageLang(params)).t.location });
export default async function Location({ params }: PageProps<'/[lang]/location'>) {
  const { lang, t, c } = await pageLang(params), on = (part: string) => !c.off.includes(`part.${part}`), near = c.nearby.filter(n => n.name);
  return <><section className={`band deep ${on('map') ? 'where' : ''}`}><div><h1 className="big">{t.locH}</h1>
    {on('trip') && <div className="trip"><i className="car" aria-hidden="true" /><div><b>{t.about} {c.info.airportMin} {t.min}</b></div><div><b>{t.about} {c.info.cityMin} {t.min}</b></div><span>{t.air}</span><span>{c.info.name}</span><span>{t.city}</span></div>}
    <div className="stack">{t.locP && <p>{t.locP}</p>}{SITE.demo && <p className="small">{t.locN}</p>}</div></div>
    {on('map') && <iframe title={t.map} src={`https://www.google.com/maps?q=${encodeURIComponent(c.info.area)}&hl=${lang}&z=15&output=embed`} allowFullScreen />}</section>
    {on('photo') && <div className="vista" data-p><Photo p={c.photos.view} lang={lang} sizes="100vw" /></div>}
    {on('near') && near.length > 0 && <section className="band"><div className="head"><h2>{t.nearH}</h2></div><ul className="near">{near.map(n => <li key={n.name}><h3>{n.name}</h3><p>{n.about[lang]}</p></li>)}</ul></section>}<Motion /></>;
}
