import Link from 'next/link';
import { Large } from '@/components/Banners';
import { Letters, Photo, RoomInfo, Split, Words } from '@/components/bits';
import { Find } from '@/components/Dates';
import { Gallery } from '@/components/Gallery';
import { Motion } from '@/components/Motion';
import { WhatsApp } from '@/components/WhatsApp';
import { getBanners, pageLang } from '@/lib/page';
import { usualStay } from '@/lib/rules';
import { SITE, offered, roomPhotos } from '@/lib/site';

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const { lang, t, c } = await pageLang(params), { photos: p } = c, rooms = offered(c.rooms), on = (part: string) => !c.off.includes(`part.${part}`), { large } = await getBanners(), mark = c.info.name.split(' ')[0]!;
  return <>
    <section className="hero photo">
      <Photo p={p.hero} lang={lang} className="scene" sizes="100vw" first /><Photo p={p.view} lang={lang} className="day" sizes="100vw" decor first />
      <div className="say"><h1><span className="mark" style={{ '--fit': 7 / Math.max(7, mark.length) } as React.CSSProperties}>{mark.toLowerCase()}</span><span className="line">{t.line}</span></h1>{t.sub && <p>{t.sub}</p>}</div>
    </section>
    <div className="fw"><Find lang={lang} start={usualStay()} /></div>
    {t.say.length > 0 && <section className="state"><p data-p data-words>{t.say.map(([text, kind], i) => {
      const w = <Words key={i} text={text} />;
      return kind === 'b' ? <b key={i}>{w}</b> : kind ? <Link key={i} href={`/${lang}/${kind}`}>{w}</Link> : w;
    })}</p></section>}
    {large.map((b, i) => <Large key={i} b={b} lang={lang} />)}
    {on('rooms') && <section className="rms" data-on={rooms[0]!.id}>
      <div className="side"><h2>{t.roomsH}</h2>
        <ol>{rooms.map((r, i) => <li key={r.id} className={i ? '' : 'on'} data-r={r.id}><a href={`#rm-${r.id}`}>{r.name[lang]}</a><div className="more"><div><RoomInfo room={r} lang={lang} t={t} /></div></div></li>)}</ol>
        <p className="small">{t.roomsP}{SITE.demo && <>{t.roomsP && <br />}{t.stock}</>}</p></div>
      <div className="reel">{rooms.map(r => <article key={r.id} id={`rm-${r.id}`} data-r={r.id}><Gallery photos={roomPhotos(p, r.id)} name={r.name[lang]} lang={lang} /><div className="info"><h3>{r.name[lang]}</h3><RoomInfo room={r} lang={lang} t={t} /></div></article>)}</div>
    </section>}
    {on('view') && <Split p={p.view} small={p.viewSmall} lang={lang} title={t.viewH} text={t.viewP} action={t.viewA} to="location" />}
    {on('house') && <Split p={p.house} small={p.houseSmall} lang={lang} title={t.houseH} text={t.houseP} action={t.houseA} to="stay" flip />}
    {on('hl') && t.hl.some(([a]) => a) && <section className="bigs">{t.hl.filter(([a]) => a).map(([a, b], i) => <div key={a} data-p className={i % 2 ? 'l' : ''}><h2>{a}</h2><p>{b}</p></div>)}</section>}
    {SITE.demo && <section className="band two"><h2>{t.revH}</h2><p>{t.revP}</p></section>}
    {on('end') && <section className="end"><h2 className="grow"><Letters text={t.endH} />{t.endP && <span className="at">{t.endP}</span>}</h2>
      <ul>{t.endA[0] && <li><Link href={`/${lang}/book`}>{t.endA[0]}</Link></li>}{t.endA[1] && <li><Link href={`/${lang}/location`}>{t.endA[1]}</Link></li>}{t.endA[2] && c.info.whatsapp && <li><WhatsApp label={t.endA[2]} /></li>}</ul></section>}
    <Motion />
  </>;
}
