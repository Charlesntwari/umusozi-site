'use client';
import { useActionState } from 'react';
import type { Status } from '@/lib/bookings';
import { login, move } from './actions';

export function Login() {
  const [error, act, busy] = useActionState(login, '');
  return <form action={act} className="stack login"><label>Password<input type="password" name="password" autoComplete="current-password" required autoFocus /></label><p className="err" role="alert">{error}</p><div><button className="pri" disabled={busy}>Log in</button></div></form>;
}
export interface Choice { to: Status; label: string; ask?: string }
export function Choices({ id, name, choices }: { id: string; name: string; choices: Choice[] }) {
  const [error, act, busy] = useActionState(move, '');
  return <div className="stack">{choices.length > 0 && <div className="row">{choices.map((c, i) => <form key={c.to} action={act} onSubmit={e => { if (c.ask && !confirm(c.ask)) e.preventDefault(); }}>
    <input type="hidden" name="id" value={id} /><input type="hidden" name="to" value={c.to} /><button className={i ? 'txt' : 'sec'} disabled={busy} aria-label={`${c.label}, ${name}`}>{c.label}</button></form>)}</div>}
    <p className="err" role="alert">{error}</p></div>;
}
