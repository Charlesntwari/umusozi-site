'use client';
import { useSite } from './Content';

/** Opens WhatsApp with a first message ready to send. Without a number there is nothing to open, so it shows nothing. */
export function WhatsApp({ label, className = '', float }: { label: string; className?: string; float?: boolean }) {
  const { t, info } = useSite();
  if (!info.whatsapp) return null;
  return <a className={float ? 'chat' : `btn ${className}`} target="_blank" rel="noopener" href={`https://wa.me/${info.whatsapp}?text=${encodeURIComponent(t.waMsg)}`}>
    {float && <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.700 13.600L3 21l4.500-1.200A9 9 0 1 0 12 3zM8 10.500h8M8 14h5" /></svg>}{float ? <span className="say-it">{label}<span className="sr">, WhatsApp</span></span> : label}</a>;
}
