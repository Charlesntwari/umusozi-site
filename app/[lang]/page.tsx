import Link from 'next/link';
import { Letters, Photo, RoomInfo, Split, Words } from '@/components/bits';
import { Find } from '@/components/Dates';
import { Motion } from '@/components/Motion';
import { WhatsApp } from '@/components/WhatsApp';
import { pageLang } from '@/lib/page';
import { usualStay } from '@/lib/rules';
import { ROOMS, SITE } from '@/lib/site';

export const revalidate = 3600; // the booking bar starts from today's date

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const { lang, t } = await pageLang(params);
  return <>
    <section className="hero photo">
      <Photo id="hero" lang={lang} className="scene" sizes="100vw" first /><Photo id="view" lang={lang} className="day" sizes="100vw" decor first />
      <div className="say"><h1><span className="mark">umusozi</span><span className="line">{t.line}</span></h1><p>{t.sub}</p></div>
    </section>
    <div className="fw"><Find lang={lang} start={usualStay()} /></div>
    <section className="state"><p data-p data-words>{t.say.map(([text, kind], i) => {
      const w = <Words key={i} text={text} />;
      return kind === 'b' ? <b key={i}>{w}</b> : kind ? <Link key={i} href={`/${lang}/${kind}`}>{w}</Link> : w;
    })}</p></section>
    <section className="rms" data-on={ROOMS[0]!.id}>
      <div className="side"><h2>{t.roomsH}</h2>
        <ol>{ROOMS.map((r, i) => <li key={r.id} className={i ? '' : 'on'} data-r={r.id}><a href={`#rm-${r.id}`}>{r.name[lang]}</a><div className="more"><div><RoomInfo room={r} lang={lang} /></div></div></li>)}</ol>
        <p className="small">{t.roomsP}{SITE.demo && <><br />{t.stock}</>}</p></div>
      <div className="reel">{ROOMS.map(r => <article key={r.id} id={`rm-${r.id}`} data-r={r.id}><Photo id={r.id} lang={lang} /><div className="info"><h3>{r.name[lang]}</h3><RoomInfo room={r} lang={lang} /></div><Photo id={r.id + '2'} lang={lang} /></article>)}</div>
    </section>
    <Split id="view" lang={lang} title={t.viewH} text={t.viewP} action={t.viewA} to="location" />
    <Split id="house" lang={lang} title={t.houseH} text={t.houseP} action={t.houseA} to="stay" flip />
    <section className="bigs">{t.hl.map(([a, b], i) => <div key={a} data-p className={i % 2 ? 'l' : ''}><h2>{a}</h2><p>{b}</p></div>)}</section>
    {SITE.demo && <section className="band two"><h2>{t.revH}</h2><p>{t.revP}</p></section>}
    <section className="end"><h2 className="grow"><Letters text={t.endH} /><span className="at">{t.endP}</span></h2>
      <ul><li><Link href={`/${lang}/book`}>{t.endA[0]}</Link></li><li><Link href={`/${lang}/location`}>{t.endA[1]}</Link></li><li><WhatsApp lang={lang} label={t.endA[2]!} /></li></ul></section>
    <Motion />
  </>;
}
