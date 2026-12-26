import '@fontsource/young-serif';
import '@fontsource-variable/instrument-sans';
import '../style.css';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { leavePreview } from '@/app/owner/site/actions';
import { Ridge } from '@/components/bits';
import { Strip } from '@/components/Banners';
import { ContentProvider } from '@/components/Content';
import { Header } from '@/components/Header';
import { WhatsApp } from '@/components/WhatsApp';
import { getBanners, getContent, previewing } from '@/lib/page';
import { SITE, isLang, offered } from '@/lib/site';
import { themeCss } from '@/lib/themes';

type Params = { params: Promise<{ lang: string }> };
// Built for each visit, so what the owner publishes shows at once.
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { info, text } = await getContent();
  return { title: { default: info.name, template: `%s | ${info.name}` }, description: text[lang].sub || undefined, robots: SITE.demo ? { index: false } : undefined };
}

export default async function Layout({ children, params }: Params & { children: ReactNode }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const c = await getContent(), preview = await previewing(), { strip } = await getBanners(), t = c.text[lang], { info } = c;
  const credits = [...new Map(Object.values(c.photos).filter(p => p.by).map(p => [p.src, p])).values()];
  return <html lang={lang} data-scroll-behavior="smooth" data-mode={c.mode}><head><style dangerouslySetInnerHTML={{ __html: themeCss(c.theme, c.mode) }} /></head><body><ContentProvider value={{ t, info, rooms: offered(c.rooms), photos: c.photos, preview, off: c.off }}>
    {preview && <div id="preview"><p><b>Preview.</b> Guests can’t see these changes until you publish them.</p><form action={leavePreview}><button className="txt">Close preview</button></form></div>}
    {SITE.demo && <div id="demo"><p>{t.demo}</p><a href="/owner">{t.owner}</a></div>}
    {strip && <Strip b={strip} lang={lang} />}
    <Header lang={lang} />
    <main id="main" className="enter" tabIndex={-1}>{children}</main>
    <footer><Ridge /><div className="band deep three">
      <div className="stack"><h3>{info.name}</h3><p>{info.area}</p></div>
      {(info.phone || info.email) && <div className="stack"><h3>{t.contact}</h3><p>{info.phone}{info.phone && info.email && <br />}{info.email}</p>{SITE.demo && <p className="small">{t.placeholder}</p>}</div>}
      <div className="stack">{info.reception[lang] && <><h3>{t.reception}</h3><p>{info.reception[lang]}</p></>}<div><WhatsApp label={t.chat} className="sec" /></div></div>
      {credits.length > 0 && <p className="small cred">{t.credits}: {credits.map((p, i) => <span key={p.src}>{i > 0 && '; '}{p.url ? <a href={p.url} target="_blank" rel="noopener">{p.by}</a> : p.by}{p.from && `, ${p.from}`}</span>)}</p>}
    </div></footer>
    {!c.off.includes('part.chat') && <WhatsApp float label={t.float} />}
  </ContentProvider></body></html>;
}
