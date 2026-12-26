import { payMode, simulate } from '@/lib/payments';

/** Stands in for the guest's phone in the demo. Gone as soon as real payment keys are set. */
export async function POST(req: Request, { params }: { params: Promise<{ key: string }> }) {
  if (payMode() !== 'simulated') return new Response(null, { status: 404 });
  const body = (await req.json().catch(() => null)) as { ok?: unknown } | null;
  await simulate((await params).key, body?.ok === true);
  return new Response(null, { status: 204 });
}
