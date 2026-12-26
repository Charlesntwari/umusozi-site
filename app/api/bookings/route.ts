import { Refused, createBooking, readInput } from '@/lib/bookings';
import { notifyGuest, notifyOwner } from '@/lib/notify';
import { previewing } from '@/lib/page';
import { askForDeposit, payMode, provider } from '@/lib/payments';
import { published } from '@/lib/store';

export async function POST(req: Request) {
  // Other websites can't send JSON here without the browser asking first, and we never say yes.
  if (!req.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 415 });
  // A preview can show prices that aren't published yet.
  if (await previewing()) return Response.json({ why: 'preview' }, { status: 403 });
  const { rooms, off } = await published(), read = readInput(await req.json().catch(() => null), rooms, off), mode = payMode();
  if ('errors' in read) return Response.json({ errors: read.errors }, { status: 400 });
  const { input } = read;
  if (input.pay === 'now' && (mode === 'off' || (mode !== 'simulated' && input.net !== 'mtn'))) return Response.json({ errors: ['momo'] }, { status: 400 });
  try {
    const { booking, paymentId } = await createBooking(input, provider());
    if (paymentId) await askForDeposit(booking, paymentId, input.momo);
    else await Promise.all([notifyOwner(booking), notifyGuest(booking)]);
    return Response.json({ key: booking.id }, { status: 201 });
  } catch (e) {
    if (e instanceof Refused) return Response.json({ why: e.why }, { status: e.why === 'busy' ? 429 : 409 });
    throw e;
  }
}
