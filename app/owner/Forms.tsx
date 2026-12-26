'use client';
import { useActionState, useRef } from 'react';
import type { Status } from '@/lib/bookings';
import { login, move, told } from './actions';

export function Login() {
  const [error, act, busy] = useActionState(login, '');
  return <form action={act} className="stack"><label>Password<input type="password" name="password" autoComplete="current-password" required autoFocus aria-invalid={!!error} aria-describedby="wrong" /></label><p className="err" id="wrong" role="alert">{error}</p><button className="pri" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button></form>;
}

/** Opens WhatsApp with the update already written. The owner checks it and presses send there. */
export const Tell = ({ id, status, name, href }: { id: string; status: Status; name: string; href: string }) =>
  <a className="btn sec" href={href} target="_blank" rel="noopener" aria-label={`Send update on WhatsApp, ${name}`} onClick={() => { told(id, status).catch(() => {}); }}>Send update on WhatsApp</a>;

export interface Choice { to: Status; label: string; ask?: { title: string; text: string; no: string } }
export function Choices({ id, name, choices, urgent }: { id: string; name: string; choices: Choice[]; urgent: boolean }) {
  const [error, act, busy] = useActionState(move, '');
  return choices.length > 0 && <><div className="row">{choices.map((c, i) => <One key={c.to} c={c} strong={urgent && !i} {...{ id, name, act, busy, error }} />)}</div>
    <p className="err" role="alert">{error}</p></>;
}

/** One button. A choice that can't be undone asks first. */
function One({ c, strong, id, name, act, busy, error }: { c: Choice; strong: boolean; id: string; name: string; act: (f: FormData) => void; busy: boolean; error: string }) {
  const box = useRef<HTMLDialogElement>(null), look = strong ? 'pri' : 'sec', label = `${c.label}, ${name}`;
  const send = (text: string) => <form action={act}><input type="hidden" name="id" value={id} /><input type="hidden" name="to" value={c.to} />
    <button className={c.ask ? 'pri' : look} disabled={busy} aria-label={c.ask ? undefined : label}>{text}</button></form>;
  if (!c.ask) return send(c.label);
  return <><button type="button" className={look} disabled={busy} aria-label={label} onClick={() => box.current?.showModal()}>{c.label}</button>
    <dialog ref={box} aria-label={c.ask.title}><div className="stack"><h2>{c.ask.title}</h2><p>{c.ask.text}</p>{error && <p className="err">{error}</p>}
      <div className="row">{send(c.label)}<button type="button" className="sec" onClick={() => box.current?.close()}>{c.ask.no}</button></div></div></dialog></>;
}
