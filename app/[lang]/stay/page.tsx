import type { Metadata } from 'next';
import { Fragment } from 'react';
import { Plain } from '@/components/bits';
import { Motion } from '@/components/Motion';
import { pageLang } from '@/lib/page';
import { SITE } from '@/lib/site';

export const generateMetadata = async ({ params }: PageProps<'/[lang]/stay'>): Promise<Metadata> => ({ title: (await pageLang(params)).t.stay });
export default async function Stay({ params }: PageProps<'/[lang]/stay'>) {
  const { t } = await pageLang(params);
  return <><section className="band two"><div className="stack"><h1>{t.stayH}</h1><dl>{t.facts.map(([a, b]) => <Fragment key={a}><dt>{a}</dt><dd>{b}</dd></Fragment>)}</dl></div><div className="stack"><h2>{t.facH}</h2><Plain items={t.fac} cols /></div></section>
    <section className="band tint two"><h2>{t.aboutH}</h2><div className="stack">{t.aboutP.map(p => <p key={p}>{p}</p>)}{SITE.demo && <p className="soft small">{t.aboutN}</p>}</div></section><Motion /></>;
}
