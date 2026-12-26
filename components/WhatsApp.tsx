'use client';
import { useRef } from 'react';
import { SITE, type Lang } from '@/lib/site';
import { T } from '@/lib/text';

/** Opens WhatsApp when the client has a number in lib/site.ts. Otherwise shows what the message would be. */
export function WhatsApp({ lang, label, className }: { lang: Lang; label: string; className?: string }) {
  const t = T[lang], box = useRef<HTMLDialogElement>(null);
  if (SITE.whatsapp) return <a className={`btn ${className ?? ''}`} target="_blank" rel="noopener" href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(t.waMsg)}`}>{label}</a>;
  return <>
    <button type="button" className={className} onClick={() => box.current?.showModal()}>{label}</button>
    <dialog ref={box} aria-label={t.waH}><div className="stack"><h2>{t.waH}</h2><p className="wa">{t.waMsg}</p><p>{t.waP}</p><div><button type="button" className="pri" onClick={() => box.current?.close()}>{t.close}</button></div></div></dialog>
  </>;
}
