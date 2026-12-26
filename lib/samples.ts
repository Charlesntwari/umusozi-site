import type { Db } from './db';
import { addDays, today } from './dates';
import { ROOMS, SITE } from './site';

/** Made-up bookings, so the owner's page has something to show on a new local copy. */
export async function addSamples(db: Db) {
  const [count] = await db.query<{ n: number }>('select count(*)::int as n from bookings');
  if (count?.n) return;
  const t = today();
  const rows: [string, string, number, number, number, string, string, string][] = [
    ['UM-1012', 'standard', 0, 3, 1, 'Eric N.', 'full', ''],
    ['UM-1013', 'deluxe', 5, 2, 2, 'Tom & Ines', 'confirmed', ''],
    ['UM-1014', 'deluxe', 1, 3, 1, 'Sofia M.', 'paid', ''],
    ['UM-1015', 'family', 2, 4, 4, 'Keza family', 'paid', 'One child, aged 6'],
    ['UM-1016', 'standard', 6, 2, 2, 'Jean P.', 'request', 'Arriving late, around 9 PM'],
  ];
  for (const [i, [ref, id, from, len, guests, name, status, note]] of rows.entries()) {
    const total = ROOMS.find(r => r.id === id)!.price * len, deposit = Math.round(total * SITE.depositRate);
    await db.query(
      `insert into bookings (ref, room_id, check_in, check_out, guests, name, phone, email, note, total, deposit, paid, status, sample, created_at)
       values ($1,$2,$3,$4,$5,$6,'+250 700 000 000','guest@example.com',$7,$8,$9,$10,$11::booking_status,true, now() - make_interval(hours => $12::int))`,
      [ref, id, addDays(t, from), addDays(t, from + len), guests, name, note, total, deposit, status === 'full' ? total : status === 'paid' ? deposit : 0, status, 24 - i]);
  }
  await db.query('insert into blocked_nights values ($1, $2)', ['standard', addDays(t, 9)]);
}
