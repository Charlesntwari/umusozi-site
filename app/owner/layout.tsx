import '@fontsource/young-serif';
import '@fontsource-variable/instrument-sans';
import '../style.css';
import './owner.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SITE } from '@/lib/site';

export const metadata: Metadata = { title: `Owner’s page | ${SITE.name}`, robots: { index: false, follow: false } };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{SITE.demo && <div id="demo"><p>Demo website. This guesthouse is fictional, and no booking or payment is real.</p><a href="/en">Back to the guest site</a></div>}{children}</body></html>;
}
