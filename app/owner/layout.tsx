import '@fontsource/young-serif';
import '@fontsource-variable/instrument-sans';
import '../style.css';
import './owner.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SITE } from '@/lib/site';
import { published } from '@/lib/store';
import { themeCss } from '@/lib/themes';

export const dynamic = 'force-dynamic';
export const generateMetadata = async (): Promise<Metadata> => ({ title: `Owner’s page | ${(await published()).info.name}`, robots: { index: false, follow: false } });
export default async function Layout({ children }: { children: ReactNode }) {
  const { theme, mode } = await published();
  return <html lang="en" data-mode={mode}><head><style dangerouslySetInnerHTML={{ __html: themeCss(theme, mode) }} /></head><body>{SITE.demo && <div id="demo"><p>Demo website. This guesthouse is fictional, and no booking or payment is real.</p><a href="/en">Back to the guest site</a></div>}{children}</body></html>;
}
