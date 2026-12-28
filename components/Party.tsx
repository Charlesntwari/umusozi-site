'use client';
import { useEffect, useRef, useState } from 'react';
import { fewestRooms, mostGuests, mostRooms, type Stay } from '@/lib/rules';
import { guestsText, roomsText } from './bits';
import { useSite } from './Content';
import { openAt } from './place';

/** How many rooms, adults and children. More guests than the chosen rooms can hold adds a room by itself. */
export function Party({ stay, change }: { stay: Stay; change: (s: Stay) => void }) {
  const { t, rooms } = useSite(), [open, setOpen] = useState(false), box = useRef<HTMLDialogElement>(null), from = useRef<HTMLButtonElement>(null);
  const adults = stay.guests - stay.children, most = mostGuests(rooms), least = fewestRooms(rooms, stay.guests);
  useEffect(() => { if (open && !box.current!.open) openAt(box.current!, from.current!); }, [open]);

  const people = (guests: number, children: number) => change({ ...stay, guests, children, rooms: Math.max(stay.rooms, fewestRooms(rooms, guests)) });
  const line = (label: string, note: string, n: number, min: number, max: number, set: (n: number) => void) => <div className="count-row" role="group" aria-label={note ? `${label}, ${note}` : label}>
    <p><b>{label}</b>{note && <span className="small soft">{note}</span>}</p>
    <div className="stepper"><button type="button" className="sec" aria-label={`${t.fewer}: ${label}`} aria-disabled={n <= min} onClick={() => { if (n > min) set(n - 1); }}>−</button>
      <output aria-live="polite">{n}</output>
      <button type="button" className="sec" aria-label={`${t.more}: ${label}`} aria-disabled={n >= max} onClick={() => { if (n < max) set(n + 1); }}>+</button></div></div>;

  return <div className="cell"><button ref={from} type="button" className="when" aria-haspopup="dialog" onClick={() => setOpen(true)}><span>{t.party}</span><b>{guestsText(stay.guests, t)}, {roomsText(stay.rooms, t)}</b></button>
    <input type="hidden" name="guests" value={stay.guests} /><input type="hidden" name="children" value={stay.children} /><input type="hidden" name="rooms" value={stay.rooms} />
    <dialog ref={box} className="cal party" aria-label={t.party} onClose={() => setOpen(false)} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      {open && <div className="cal-in">
        {line(t.roomsN, '', stay.rooms, least, mostRooms(rooms), n => change({ ...stay, rooms: n }))}
        {line(t.adults, t.adultsP, adults, 1, most - stay.children, n => people(n + stay.children, stay.children))}
        {line(t.children, t.childrenP, stay.children, 0, most - adults, n => people(adults + n, n))}
        <button type="button" className="pri" onClick={() => box.current!.close()}>{t.done}</button></div>}
    </dialog></div>;
}
