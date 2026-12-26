'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isOwner, signIn, signOut } from '@/lib/auth';
import { getBooking, markTold, moveBooking, toggleNight, type Status } from '@/lib/bookings';
import { getDb } from '@/lib/db';
import { notifyGuest } from '@/lib/notify';
import { addSamples } from '@/lib/samples';
import { SITE } from '@/lib/site';
import { published } from '@/lib/store';

// Each action can be called from outside the page, so each one checks the login itself.
const guard = async () => { if (!(await isOwner())) redirect('/owner'); };
const text = (f: FormData, k: string) => String(f.get(k) ?? '');

export async function login(_: string, form: FormData): Promise<string> {
  const result = await signIn(text(form, 'password'));
  if (result === 'ok') redirect('/owner');
  return result === 'wait' ? 'Too many wrong tries. Wait 15 minutes, then try again.' : 'That password isn’t right.';
}
export async function logout() { await signOut(); redirect('/owner'); }

export async function move(_: string, form: FormData): Promise<string> {
  await guard();
  const id = text(form, 'id'), result = await moveBooking(id, text(form, 'to') as Status);
  if (result === 'ok') await notifyGuest((await getBooking(id))!);
  revalidatePath('/owner');
  if (result === 'ok') return '';
  if (result === 'stale') return 'This booking has changed since you opened the page. Check it again.';
  const b = await getBooking(id);
  return `${b?.ref} can’t be confirmed: no ${(await published()).rooms.find(r => r.id === b?.room_id)?.name.en} is free on every night.`;
}
/** The owner opened WhatsApp with the update in it. Whether they pressed send there, the site can't see. */
export async function told(id: string, status: Status) {
  await guard();
  await markTold(String(id), String(status) as Status, 'whatsapp');
  revalidatePath('/owner');
}
export async function toggle(form: FormData) {
  await guard();
  const [id = '', night = ''] = text(form, 'cell').split('|');
  await toggleNight(id, night);
  revalidatePath('/owner');
}
export async function samples() {
  await guard();
  if (SITE.demo) await addSamples(await getDb());
  revalidatePath('/owner');
}
