import type { Metadata } from 'next';
import { BookFlow } from '@/components/BookFlow';
import { availability } from '@/lib/bookings';
import { pageLang } from '@/lib/page';
import { payMode } from '@/lib/payments';
import { dateProblem, fewestRooms, mostGuests, mostRooms, usualStay } from '@/lib/rules';
import { offered } from '@/lib/site';

export const generateMetadata = async ({ params }: PageProps<'/[lang]/book'>): Promise<Metadata> => ({ title: (await pageLang(params)).t.check });
export default async function Book({ params, searchParams }: PageProps<'/[lang]/book'>) {
  const { lang, c } = await pageLang(params), q = await searchParams, stay = usualStay(), rooms = offered(c.rooms);
  if (!dateProblem(q.in, q.out)) { stay.in = String(q.in); stay.out = String(q.out); }
  const r = rooms.find(x => x.id === q.room), num = (v: unknown, min: number, max: number, usual: number) => { const n = typeof v === 'string' && v ? Number(v) : NaN; return Number.isInteger(n) && n >= min && n <= max ? n : usual; };
  stay.guests = Math.min(num(q.guests, 1, mostGuests(rooms), 2), mostGuests(rooms));
  stay.children = num(q.children, 0, stay.guests - 1, 0);
  // A link to one kind of room asks for as many of them as the guests need.
  stay.rooms = Math.max(num(q.rooms, 1, mostRooms(rooms), 1), fewestRooms(r && r.max * r.units >= stay.guests ? [r] : rooms, stay.guests));
  return <BookFlow lang={lang} start={stay} startRoom={r?.id ?? null} startStep={q.step === '3' && r && r.max * stay.rooms >= stay.guests ? 3 : 1} startFree={await availability(stay.in, stay.out)} mode={payMode()} />;
}
