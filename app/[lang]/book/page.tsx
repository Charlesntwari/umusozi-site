import type { Metadata } from 'next';
import { BookFlow } from '@/components/BookFlow';
import { availability } from '@/lib/bookings';
import { pageLang } from '@/lib/page';
import { payMode } from '@/lib/payments';
import { dateProblem, usualStay } from '@/lib/rules';
import { offered } from '@/lib/site';

export const generateMetadata = async ({ params }: PageProps<'/[lang]/book'>): Promise<Metadata> => ({ title: (await pageLang(params)).t.check });
export default async function Book({ params, searchParams }: PageProps<'/[lang]/book'>) {
  const { lang, c } = await pageLang(params), q = await searchParams, stay = usualStay(), rooms = offered(c.rooms);
  if (!dateProblem(q.in, q.out)) { stay.in = String(q.in); stay.out = String(q.out); }
  const r = rooms.find(x => x.id === q.room), guests = Number(q.guests);
  if (Number.isInteger(guests) && guests >= 1 && guests <= Math.max(...rooms.map(x => x.max))) stay.guests = guests;
  if (r) stay.guests = Math.min(stay.guests, r.max);
  return <BookFlow lang={lang} start={stay} startRoom={r?.id ?? null} startStep={q.step === '3' ? 3 : 1} startFree={await availability(stay.in, stay.out)} mode={payMode()} />;
}
