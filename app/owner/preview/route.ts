import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isOwner } from '@/lib/auth';
import { PREVIEW } from '@/lib/page';
/** Opens the guest site with the unpublished changes. */
export async function GET() {
  if (!(await isOwner())) redirect('/owner');
  (await cookies()).set(PREVIEW, '1', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 4 * 3600 });
  redirect('/en');
}
