import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getDb } from './db';

const COOKIE = 'umusozi_owner', HOURS = 12;
const password = () => process.env.OWNER_PASSWORD || '', secret = () => process.env.SESSION_SECRET || '';
export const loginReady = () => password().length >= 10 && secret().length >= 32;

const sign = (text: string) => createHmac('sha256', secret()).update(text).digest('hex');
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)));
/** The password is part of the signature, so changing it signs everyone out. */
const seal = (until: string) => `${until}.${sign(`${until}.${password()}`)}`;

export async function isOwner() {
  if (!loginReady()) return false;
  const value = (await cookies()).get(COOKIE)?.value ?? '', until = value.split('.')[0]!;
  return Number(until) > Date.now() && same(value, seal(until));
}

/** After 20 wrong tries in 15 minutes, everyone waits. That also stops guessing from many addresses. */
export async function signIn(given: string): Promise<'ok' | 'wrong' | 'wait'> {
  if (!loginReady()) return 'wrong';
  const { query } = await getDb();
  const [tries] = await query<{ n: number }>(`select count(*)::int as n from login_attempts where at > now() - interval '15 minutes'`);
  if ((tries?.n ?? 0) >= 20) return 'wait';
  if (!same(given, password())) {
    await query('insert into login_attempts default values');
    return 'wrong';
  }
  await query('delete from login_attempts');
  (await cookies()).set(COOKIE, seal(String(Date.now() + HOURS * 3_600_000)), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: HOURS * 3600 });
  return 'ok';
}
export const signOut = async () => { (await cookies()).delete(COOKIE); };
