import { bookingState } from '@/lib/payments';

export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const state = await bookingState((await params).key);
  if (!state) return new Response(null, { status: 404 });
  return Response.json({ status: state.booking.status }, { headers: { 'Cache-Control': 'no-store' } });
}
