'use client';
import { createContext, useContext, useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from 'react';
import type { Banner, Both, Field, Value } from '@/lib/content';
import { LANGS, type Lang } from '@/lib/site';
import type { Mode, Theme } from '@/lib/themes';
import { Flag } from '@/components/icons';
import { discard, moveBanner, publish, restore, save, saveBanner, upload, type Reply } from './actions';

const NAMES: Record<Lang, string> = { en: 'English', fr: 'French' };
const LOST: Reply = { text: 'That didn’t work. Check your connection, then try again.' };
type Action = (form: FormData) => Promise<Reply>;
interface Desk { rev: number; dirty: boolean; touch(): void; busy: boolean; reply: Reply; run(action: Action, form: FormData, done?: () => void): void }
const Context = createContext<Desk | null>(null);
const useDesk = () => useContext(Context)!;

/** Keeps track of unsaved typing, and shows one bar with the next step: first save, then preview and publish. */
export function Desk({ rev, changed, form, children }: { rev: number; changed: number; form: boolean; children: ReactNode }) {
  const [dirty, setDirty] = useState(false), [reply, setReply] = useState<Reply>({}), [busy, start] = useTransition(), edits = useRef(0), leaving = useRef(false);
  useEffect(() => {
    if (!dirty) return;
    const ask = (e: BeforeUnloadEvent) => { if (!leaving.current) e.preventDefault(); };
    addEventListener('beforeunload', ask);
    return () => removeEventListener('beforeunload', ask);
  }, [dirty]);
  const touch = () => { edits.current++; setDirty(true); };
  const run = (action: Action, data: FormData, done?: () => void) => start(async () => {
    const before = edits.current;
    data.set('rev', String(rev));
    const r = await action(data).catch(() => LOST);
    start(() => setReply(r));
    if (r.errors) setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid=true]')?.focus(), 50);
    if (!r.ok) return;
    if (done) { leaving.current = true; done(); } else if (action === save && edits.current === before) start(() => setDirty(false));
  });
  const reload = () => location.reload();
  return <Context value={{ rev, dirty, touch, busy, reply, run }}>{children}
    <div className="dock"><p role="status"><b>{dirty ? 'You have unsaved edits.' : changed ? `${changed} unpublished ${changed > 1 ? 'changes' : 'change'}.` : 'Everything is published.'}</b> {reply.text}</p>
      <div className="row">{dirty && form ? <button className="pri" form="edit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button> : <>
        <a className="btn sec" href="/owner/preview" target="_blank" rel="noopener">Preview</a>
        {changed > 0 && <><Sure label="Discard" title="Discard all unpublished changes?" text="Every tab goes back to what guests see now. Banners stay as they are. This can’t be undone." no="Keep changes" action={discard} done={reload} />
          <button className="pri" disabled={busy} onClick={() => run(publish, new FormData())}>{busy ? 'Working…' : 'Publish'}</button></>}</>}</div></div></Context>;
}
/** A button that asks first. */
function Sure({ label, title, text, no, action, data = {}, done, say }: { label: string; title: string; text: string; no: string; action: Action; data?: Record<string, string>; done?: () => void; say?: string }) {
  const { run, busy } = useDesk(), box = useRef<HTMLDialogElement>(null);
  const go = () => { const f = new FormData(); for (const [k, v] of Object.entries(data)) f.set(k, v); box.current?.close(); run(action, f, done); };
  return <><button type="button" className="sec" disabled={busy} aria-label={say} onClick={() => box.current?.showModal()}>{label}</button>
    <dialog ref={box} aria-label={title}><div className="stack"><h2>{title}</h2><p>{text}</p><div className="row"><button type="button" className="pri" onClick={go}>{label}</button><button type="button" className="sec" onClick={() => box.current?.close()}>{no}</button></div></div></dialog></>;
}
/** The form on a tab. It is sent by hand, because React empties a form that uses `action`. */
export function Edit({ action = 'save', children }: { action?: 'save' | 'banner'; children: ReactNode }) {
  const { run, touch } = useDesk();
  const send = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (action === 'save') run(save, new FormData(e.currentTarget)); else run(saveBanner, new FormData(e.currentTarget), () => location.assign('/owner/site?tab=banners')); };
  return <form id="edit" className="edit" noValidate onSubmit={send} onChange={touch}>{children}</form>;
}

function One({ name, label, value, max, long, lines, type = 'text', help, lang }: { name: string; label: string; value: string; max: number; long?: boolean; lines?: boolean; type?: string; help?: string; lang?: Lang }) {
  const { reply } = useDesk(), error = reply.errors?.[name], id = `f-${name}`;
  const common = { name, id, defaultValue: value, lang, 'aria-invalid': !!error, 'aria-describedby': `${id}-h` };
  return <div className="one"><label htmlFor={id}>{lang ? <span className="with-flag"><Flag lang={lang} />{label}</span> : label}</label>
    {long || lines ? <textarea {...common} rows={lines ? 5 : Math.min(8, Math.ceil(Math.max(value.length, max / 6) / 48))} /> : <input {...common} type={type} inputMode={type === 'number' ? 'numeric' : undefined} />}
    <p id={`${id}-h`} className={error ? 'err' : 'small soft'}>{error ?? help}</p></div>;
}
/** English beside French. */
const Pair = ({ name, value, max, long, lines }: { name: string; value: Both; max: number; long?: boolean; lines?: boolean }) => <div className="pair">{LANGS.map(l => <One key={l} name={`${name}|${l}`} label={NAMES[l]} lang={l} value={value[l]} {...{ max, long, lines }} />)}</div>;

/** Shows or hides something on the site. The hidden field tells the server the box was there, even when it isn't ticked. */
export const Switch = ({ k, off, label = 'Show on the site', say }: { k: string; off: boolean; label?: string; say?: string }) => <div className="show"><input type="hidden" name="switch" value={k} /><label className="chk"><input type="checkbox" name="on" value={k} defaultChecked={!off} />{label}{say && <span className="sr">: {say}</span>}</label></div>;
export type Shown = Field & { value: Value; stale?: Lang; off?: boolean };
export function Row({ f }: { f: Shown }) {
  const sw = f.sw && <Switch k={f.sw} off={!!f.off} say={f.label.replace(/: title$/, '')} />;
  if (typeof f.value !== 'object') return <div className="solo"><One name={f.path} label={f.label} value={String(f.value)} max={f.max} type={f.kind === 'int' ? 'number' : f.kind === 'email' ? 'email' : 'text'} help={f.help} />{sw}</div>;
  return <fieldset className="field"><legend>{f.label}{f.stale && <span className="tag held">{NAMES[f.stale]} may need updating</span>}</legend>{sw}{f.help && <p className="small soft">{f.help}</p>}
    <Pair name={f.path} value={f.value} max={f.max} long={f.max > 120} lines={f.kind === 'lines'} />
    {f.stale && <label className="chk"><input type="checkbox" name="right" value={f.path} />The {NAMES[f.stale]} is still correct</label>}</fieldset>;
}

/** Makes a photo small enough to send. This also removes the place and camera details stored in it. */
async function shrink(file: File): Promise<Blob | null> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  if (!img) return null;
  const k = Math.min(1, 2000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
}
function Picker({ name, label, src, onNew, spare }: { name: string; label: string; src: string; onNew?: (src: string) => void; spare?: boolean }) {
  const { touch, reply } = useDesk(), [state, set] = useState({ src, error: '', busy: false }), error = state.error || reply.errors?.[name];
  const pick = async (file?: File) => {
    if (!file) return;
    set(s => ({ ...s, busy: true, error: '' }));
    const small = await shrink(file), form = new FormData();
    if (small) form.set('file', small, 'photo.jpg');
    const r = small ? await upload(form).catch(() => ({ error: LOST.text! })) : { error: 'This file can’t be opened. Choose a JPEG, PNG or WebP photo.' };
    if ('error' in r) return set(s => ({ ...s, busy: false, error: r.error }));
    set({ src: r.src, busy: false, error: '' }); touch(); onNew?.(r.src);
  };
  // eslint-disable-next-line @next/next/no-img-element
  return <div className="picker">{state.src ? <img src={state.src} alt="" loading="lazy" /> : <div className="none">No photo</div>}<input type="hidden" name={name} value={state.src} />
    <label className="btn sec">{state.busy ? 'Uploading…' : state.src ? 'Replace photo' : 'Choose a photo'}<input type="file" className="sr" accept="image/jpeg,image/png,image/webp" aria-label={`${label}: choose a photo`} disabled={state.busy} onChange={e => { e.stopPropagation(); pick(e.target.files?.[0]); e.target.value = ''; }} /></label>
    {spare && state.src && <button type="button" className="txt" disabled={state.busy} aria-label={`${label}: remove the photo`} onClick={() => { set({ src: '', error: '', busy: false }); touch(); onNew?.(''); }}>Remove photo</button>}
    <p className="err" role="alert">{error}</p></div>;
}
/** A new photo needs its own description and credit, so the old ones are cleared. */
export function PhotoRow({ id, title, src, alt, credit, extra, spare }: { id: string; title: string; src: string; alt: Shown; credit: Shown[]; extra?: ReactNode; spare?: boolean }) {
  const [fresh, setFresh] = useState(0), v = (f: Shown): Shown => (fresh ? { ...f, stale: undefined, value: typeof f.value === 'object' ? { en: '', fr: '' } : '' } : f);
  return <section className="shot"><h2>{title}</h2>{extra}<Picker name={`photo.${id}.src`} label={title} src={src} spare={spare} onNew={() => setFresh(n => n + 1)} />
    <div className="stack" key={fresh}><Row f={v(alt)} /><details open={fresh > 0}><summary>Credit, if the photographer asks for one</summary><div className="stack">{credit.map(f => <Row key={f.path} f={v(f)} />)}</div></details></div></section>;
}
/** More photos of one room. Empty places stay out of the way until the owner asks for one. */
export function MorePhotos({ room, slots }: { room: string; slots: { id: string; src: string; alt: Shown; credit: Shown[] }[] }) {
  const [open, setOpen] = useState(() => slots.filter(s => s.src).map(s => s.id)), next = slots.find(s => !open.includes(s.id));
  return <>{slots.filter(s => open.includes(s.id)).map(s => <PhotoRow key={s.id} {...s} title={`${room}, more photos`} spare />)}
    <div className="shot-add">{next ? <button type="button" className="sec" onClick={() => setOpen([...open, next.id])}>Add another photo of the {room}</button> : <p className="small soft">The {room} has all {slots.length + 2} photos it can have.</p>}</div></>;
}

export function Looks({ themes, theme, mode }: { themes: Record<string, Theme>; theme: string; mode: Mode }) {
  return <><fieldset><legend>Colour combo</legend><div className="looks">{Object.entries(themes).map(([id, t]) => <label key={id} className="look">
    <span className="mini" aria-hidden="true">{[t.light, t.dark].map((s, i) => <span key={i} style={{ background: s.bg, color: s.ink }}><b>Aa</b><i style={{ background: s.card }} /><i style={{ background: s.s1 }} /><em style={{ background: t.accent }} /><u style={{ background: i ? t.dark.pit : s.deep }} /></span>)}</span>
    <span className="chk"><input type="radio" name="look.theme" value={id} defaultChecked={id === theme} />{t.name}</span></label>)}</div></fieldset>
    <fieldset><legend>Light or dark</legend><div className="modes">{([['auto', 'Automatic', 'Follows each guest’s phone or computer'], ['light', 'Always light', 'The left half of each preview'], ['dark', 'Always dark', 'The right half of each preview']] as const).map(([v, a, b]) =>
      <label key={v} className="opt"><input type="radio" name="look.mode" value={v} defaultChecked={v === mode} /><span><b>{a}</b>{b}</span></label>)}</div></fieldset></>;
}

export function BannerForm({ id, b, links }: { id: string; b: Banner; links: Record<string, string> }) {
  const { reply } = useDesk(), known = Object.hasOwn(links, b.link), [kind, setKind] = useState(b.kind), [link, setLink] = useState(known ? b.link : 'other'), [photo, setPhoto] = useState(b.photo), large = kind === 'large';
  const two = (name: 'title' | 'text' | 'button' | 'alt', label: string, max: number, help?: string) => <fieldset className="field"><legend>{label}</legend>{help && <p className="small soft">{help}</p>}<Pair name={name} value={b[name]} max={max} long={max > 120} /></fieldset>;
  return <><input type="hidden" name="id" value={id} />
    <fieldset><legend>Kind of banner</legend><div className="modes two">{([['strip', 'Strip', 'One line above the menu, on every page'], ['large', 'Large', 'A wide block on the home page, with a photo if you like']] as const).map(([v, a, t]) =>
      <label key={v} className="opt"><input type="radio" name="kind" value={v} checked={kind === v} onChange={() => setKind(v)} /><span><b>{a}</b>{t}</span></label>)}</div></fieldset>
    {large && two('title', 'Heading', 80)}{two('text', 'Text', large ? 400 : 140)}
    <div className="field stack"><label>Button leads to<select name="link" value={link} onChange={e => setLink(e.target.value)}>{Object.entries(links).map(([v, n]) => <option key={v} value={v}>{n}</option>)}<option value="other">Another website</option></select></label>
      {link === 'other' ? <One name="address" label="Address" value={known ? '' : b.link} max={400} help="Starts with https://" /> : null}<p className="err">{reply.errors?.link}</p></div>
    {link !== '' && two('button', 'Words on the button', 40)}
    {large && <div className="field stack"><p><b>Photo, if you want one</b></p><Picker name="photo" label="Banner" src={photo} onNew={setPhoto} /></div>}
    {large && photo && two('alt', 'What the photo shows', 160, 'Read aloud to guests who can’t see it.')}
    <div className="field"><div className="pair"><One name="from" label="First day" type="date" value={b.from} max={10} help="Empty: starts when you publish it." /><One name="to" label="Last day" type="date" value={b.to} max={10} help="Empty: stays until you take it down." /></div></div>
    <div className="row"><a className="btn sec" href="/owner/site?tab=banners">Back to banners</a></div></>;
}
export function BannerMoves({ id, name, live, changed }: { id: string; name: string; live: boolean; changed: boolean }) {
  const { run, busy } = useDesk(), go = (to: string) => { const f = new FormData(); f.set('id', id); f.set('to', to); run(moveBanner, f); };
  return <div className="row">{(!live || changed) && <button className="pri" disabled={busy} aria-label={`Publish ${name}`} onClick={() => go('publish')}>{live ? 'Publish changes' : 'Publish'}</button>}
    <a className="btn sec" href={`/owner/site?tab=banners&edit=${id}`} aria-label={`Edit ${name}`}>Edit</a>{live && <button className="sec" disabled={busy} aria-label={`Take down ${name}`} onClick={() => go('hide')}>Take down</button>}
    <Sure label="Delete" say={`Delete ${name}`} title="Delete this banner?" text="It also disappears from the site. This can’t be undone." no="Keep banner" action={moveBanner} data={{ id, to: 'delete' }} /></div>;
}
export const Restore = ({ id, when }: { id: number; when: string }) => <Sure label="Restore" say={`Restore ${when}`} title="Bring this version back?" text="It replaces your unpublished changes. Guests see it once you publish." no="Leave it" action={restore} data={{ id: String(id) }} done={() => location.assign('/owner/site')} />;
