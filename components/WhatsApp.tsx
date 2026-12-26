'use client';
import { useRef } from 'react';
import { useSite } from './Content';

/** Opens WhatsApp when the client has a number on the Website pages. Otherwise shows what the message would be. */
export function WhatsApp({ label, className }: { label: string; className?: string }) {
  const { t, info } = useSite(), box = useRef<HTMLDialogElement>(null);
  if (info.whatsapp) return <a className={`btn ${className ?? ''}`} target="_blank" rel="noopener" href={`https://wa.me/${info.whatsapp}?text=${encodeURIComponent(t.waMsg)}`}>{label}</a>;
  return <>
    <button type="button" className={className} onClick={() => box.current?.showModal()}>{label}</button>
    <dialog ref={box} aria-label={t.waH}><div className="stack"><h2>{t.waH}</h2><p className="wa">{t.waMsg}</p><p>{t.waP}</p><div><button type="button" className="pri" onClick={() => box.current?.close()}>{t.close}</button></div></div></dialog>
  </>;
}
