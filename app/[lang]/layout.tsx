import '@fontsource/young-serif';
import '@fontsource-variable/instrument-sans';
import '../style.css';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Ridge } from '@/components/bits';
import { Header } from '@/components/Header';
import { WhatsApp } from '@/components/WhatsApp';
import { LANGS, PHOTOS, SITE, isLang } from '@/lib/site';
import { T } from '@/lib/text';

type Params = { params: Promise<{ lang: string }> };
export const generateStaticParams = () => LANGS.map(lang => ({ lang }));
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return { title: { default: SITE.name, template: `%s | ${SITE.name}` }, description: T[lang].sub, robots: SITE.demo ? { index: false } : undefined };
}

export default async function Layout({ children, params }: Params & { children: ReactNode }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = T[lang];
  return <html lang={lang} data-scroll-behavior="smooth"><body>
    {SITE.demo && <div id="demo"><p>{t.demo}</p><a href="/owner">{t.owner}</a></div>}
    <Header lang={lang} />
    <main id="main" className="enter" tabIndex={-1}>{children}</main>
    <footer><Ridge /><div className="band deep three">
      <div className="stack"><h3>{SITE.name}</h3><p>{SITE.area}</p></div>
      <div className="stack"><h3>{t.contact}</h3><p>{SITE.phone}<br />{SITE.email}</p>{SITE.demo && <p className="small">{t.placeholder}</p>}</div>
      <div className="stack"><h3>{t.reception}</h3><p>{SITE.reception[lang]}</p><div><WhatsApp lang={lang} label={t.chat} className="sec" /></div></div>
      <p className="small cred">{t.credits}: {Object.values(PHOTOS).map((p, i) => <span key={p.src}>{i > 0 && '; '}<a href={p.url} target="_blank" rel="noopener">{p.by}</a>, {p.from}</span>)}</p>
    </div></footer>
  </body></html>;
}
