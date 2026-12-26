'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSite } from '@/components/Content';

export default function NotFound() {
  const lang = usePathname().startsWith('/fr') ? 'fr' : 'en', { t } = useSite();
  return <section className="band stack"><h1>{t.lostH}</h1><p>{t.lostP}</p><div><Link className="btn pri" href={`/${lang}`}>{t.home}</Link></div></section>;
}
