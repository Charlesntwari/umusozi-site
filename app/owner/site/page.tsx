import { redirect } from 'next/navigation';
import { Fragment, type ReactNode } from 'react';
import { Logo } from '@/components/bits';
import { isOwner } from '@/lib/auth';
import { busiest } from '@/lib/bookings';
import { EXTRA, FIELDS, LINKS, PAGES, PARTS, PHOTO_NAMES, bannerState, merge, type Banner } from '@/lib/content';
import { day } from '@/lib/format';
import { ROOMS, moreOf } from '@/lib/site';
import { banners, notReady, published, readDraft, versions } from '@/lib/store';
import { THEMES } from '@/lib/themes';
import { logout } from '../actions';
import { BannerForm, BannerMoves, Desk, Edit, Looks, MorePhotos, PhotoRow, Restore, Row, Switch, type Shown } from './Forms';

const TABS = { colours: 'Colours', texts: 'Texts', rooms: 'Rooms', photos: 'Photos', contact: 'Contact', banners: 'Banners', history: 'History' } as const;
type Tab = keyof typeof TABS;
const EMPTY: Banner = { kind: 'strip', title: { en: '', fr: '' }, text: { en: '', fr: '' }, button: { en: '', fr: '' }, link: '', photo: '', alt: { en: '', fr: '' }, from: '', to: '' };
const when = (d: Date) => new Date(d).toLocaleString('en-GB', { timeZone: 'Africa/Kigali', dateStyle: 'medium', timeStyle: 'short' });
const Head = ({ title, children }: { title: string; children: ReactNode }) => <div className="head"><h1>{title}</h1><p>{children}</p></div>;

export default async function Website({ searchParams }: PageProps<'/owner/site'>) {
  if (!(await isOwner())) redirect('/owner');
  const q = await searchParams, tab: Tab = typeof q.tab === 'string' && Object.hasOwn(TABS, q.tab) ? (q.tab as Tab) : 'colours';
  const { info } = await published(), draft = await readDraft().catch(e => { if (notReady(e)) return null; throw e; });
  const top = <header><Logo href="/en" name={info.name} /><nav aria-label="Owner’s page"><a href="/owner">Bookings</a><a href="/owner/site" aria-current="page">Website</a></nav><form action={logout}><button className="txt">Log out</button></form></header>;
  if (!draft) return <>{top}<main className="desk"><section className="band stack"><h1>One step left</h1><p>The database doesn’t have the tables for these pages yet. Run supabase/migrations/0002_site.sql in the Supabase SQL editor. On your own computer, stop the site and start it again.</p></section></main></>;

  const { data, rev, changed } = draft, c = merge(data.values, true), hidden = (k: string) => c.off.includes(k);
  // Forms get plain data only: the read and write functions of a field stay on the server.
  const shown = (group: string): Shown[] => FIELDS.filter(f => f.group === group).map(({ get, set: _, ...f }) => ({ ...f, value: get(c), stale: data.stale[f.path], off: !!f.sw && hidden(f.sw) }));
  const old = (group: string) => FIELDS.filter(f => f.group === group && data.stale[f.path]).length;
  const rows = (group: string) => shown(group).map(f => <Row key={f.path + f.off} f={f} />);
  const parts = (page: string) => PARTS[page] && <fieldset className="parts"><legend>{page === 'booking' ? 'What the booking form asks' : 'Show these parts'}</legend>{page === 'booking' && <p className="small soft">Guests always give a name and a phone number, so you can answer them. If you stop offering a pickup, also hide the texts that mention it.</p>}{Object.entries(PARTS[page]).map(([k, label]) => <Switch key={k} k={k} off={hidden(k)} label={label} />)}</fieldset>;

  let body: ReactNode, form = true;
  if (tab === 'colours') body = <><Head title="Colours">These change the guest site and your own pages.</Head><Edit><Looks themes={THEMES} theme={c.theme} mode={c.mode} /></Edit></>;
  else if (tab === 'texts') {
    const page = typeof q.page === 'string' && Object.hasOwn(PAGES, q.page) ? (q.page as keyof typeof PAGES) : 'home';
    body = <><Head title="Texts">Keep words in curly brackets, such as {'{a}'}. The site fills them in. Untick or empty what you don’t need: it disappears from the site, and its words are kept.</Head>
      <nav className="tabs" aria-label="Which texts">{Object.entries(PAGES).map(([k, [name]]) => <a key={k} href={`/owner/site?tab=texts&page=${k}`} aria-current={k === page ? 'page' : undefined}>{name}{old(k) > 0 && <span className="count" aria-label={`, ${old(k)} to check`}>{old(k)}</span>}</a>)}</nav>
      <Edit key={page}>{parts(page)}{rows(page)}</Edit></>;
  } else if (tab === 'rooms') {
    const taken = await busiest();
    body = <><Head title="Rooms">Prices and room numbers count from the moment you publish. Untick or empty what you don’t need.</Head><Edit>{ROOMS.map(({ id }) => {
      const r = c.rooms.find(x => x.id === id)!, b = taken[id], [two, one] = [shown(`room.${id}`).filter(f => typeof f.value === 'object'), shown(`room.${id}`).filter(f => typeof f.value !== 'object')];
      return <section key={id} className="group"><h2>{r.name.en}</h2><Switch k={`room.${id}`} off={hidden(`room.${id}`)} label="Offer this room. Guests who already booked it keep their booking" />{b && b.taken > r.units && <p className="warn">{b.taken} of these rooms are already booked on {day(b.night, 'en')}, but only {r.units} would exist. Those guests keep their booking, so find them another room.</p>}
        <div className="nums">{one.map(f => <Row key={f.path + f.off} f={f} />)}</div>{two.map(f => <Row key={f.path + f.off} f={f} />)}</section>;
    })}</Edit></>;
  } else if (tab === 'photos') body = <><Head title="Photos">Wide photos work best. Only use photos you took or may use. Guests see all photos of a room when they open its photos on the Home or Rooms page.</Head><Edit>{Object.entries(PHOTO_NAMES).map(([id, title]) => {
    const slot = (id: string) => { const [src, alt, ...credit] = shown(`photo.${id}`); return { id, src: String(src!.value), alt: alt!, credit }; }, room = ROOMS.find(r => id === r.id + '2');
    return <Fragment key={id}><PhotoRow {...slot(id)} title={title} extra={EXTRA.includes(id) ? <Switch k={`photo.${id}`} off={hidden(`photo.${id}`)} /> : null} />{room && <MorePhotos room={c.rooms.find(r => r.id === room.id)!.name.en} slots={moreOf(room.id).map(slot)} />}</Fragment>;
  })}</Edit></>;
  else if (tab === 'contact') {
    const all = shown('contact'), near = all.filter(f => f.path.startsWith('near.')), rest = all.filter(f => !near.includes(f));
    body = <><Head title="Contact">Shown in the footer, on the Location page and behind the WhatsApp button. Untick or empty what you don’t need.</Head><Edit><div className="nums wideish">{rest.filter(f => typeof f.value !== 'object').map(f => <Row key={f.path + f.off} f={f} />)}</div>{rest.filter(f => typeof f.value === 'object').map(f => <Row key={f.path + f.off} f={f} />)}
      <section className="group"><h2>Places nearby</h2>{near.map(f => <Row key={f.path} f={f} />)}</section></Edit></>;
  } else if (tab === 'banners') {
    const list = await banners(), found = list.find(b => b.id === q.edit), b = found?.draft ?? (q.edit === 'new' ? EMPTY : null);
    form = !!b;
    body = b ? <><Head title={found ? 'Edit banner' : 'New banner'}>Saving doesn’t put it on the site. You publish it from the list.</Head><Edit action="banner"><BannerForm id={found?.id ?? ''} b={b} links={LINKS} /></Edit></>
      : <><Head title="Banners">Each banner is published by itself. The newest strip shows on every page, and up to three large ones on the home page.</Head><div><a className="btn pri" href="/owner/site?tab=banners&edit=new">New banner</a></div>
        {list.map(({ id, draft: d, live }) => {
          const state = live && bannerState(live), edited = !!live && JSON.stringify(live) !== JSON.stringify(d), name = d.title.en || d.text.en;
          return <article key={id} className="ban"><div className="stack"><p className="row"><span className={`tag ${state === 'on' ? 'full' : state === 'soon' ? 'paid' : 'held'}`}>{!live ? 'Not published' : state === 'on' ? 'On the site' : state === 'soon' ? `Starts ${day(live.from, 'en')}` : `Ended ${day(live.to, 'en')}`}</span><span className="small soft">{d.kind === 'strip' ? 'Strip' : 'Large'}{(d.from || d.to) && `, ${d.from ? `from ${day(d.from, 'en')}` : ''}${d.from && d.to ? ' ' : ''}${d.to ? `until ${day(d.to, 'en')}` : ''}`}{edited && ', edits not published'}</span></p>
            <h2>{name}</h2>{d.title.en && <p>{d.text.en}</p>}</div><BannerMoves id={id} name={name} live={!!live} changed={edited} /></article>;
        })}{!list.length && <p>No banners yet. Use one for an offer, an event or a notice.</p>}</>;
  } else {
    const list = await versions();
    form = false;
    body = <><Head title="History">Each time you publish, that version is kept here.</Head><ul className="past">{list.map((v, i) => <li key={v.id}><div><b>{when(v.published_at)}</b><p className="small soft">{i ? '' : 'On the site now. '}{v.changes} {v.changes === 1 ? 'change' : 'changes'}</p></div>{i > 0 && <Restore id={v.id} when={when(v.published_at)} />}</li>)}
      <li><div><b>The site as it was built</b><p className="small soft">Before any of your changes.{!list.length && ' On the site now.'}</p></div>{list.length > 0 && <Restore id={0} when="the site as it was built" />}</li></ul></>;
  }
  const texts = Object.keys(PAGES).reduce((n, k) => n + old(k), 0);
  return <>{top}<main className="desk site"><Desk rev={rev} changed={changed.length} form={form}>
    <nav className="tabs main" aria-label="Website">{(Object.keys(TABS) as Tab[]).map(k => <a key={k} href={`/owner/site?tab=${k}`} aria-current={k === tab ? 'page' : undefined}>{TABS[k]}{k === 'texts' && texts > 0 && <span className="count" aria-label={`, ${texts} to check`}>{texts}</span>}</a>)}</nav>
    <div className="pane">{body}</div></Desk></main></>;
}
