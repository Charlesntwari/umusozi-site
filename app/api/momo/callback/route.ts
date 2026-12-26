import { refreshByRef } from '@/lib/payments';

// Anyone can call this address, so nothing in the message is believed. It only prompts a check with MTN.
async function hint(req: Request) {
  const body = (await req.json().catch(() => null)) as { externalId?: unknown } | null;
  if (typeof body?.externalId === 'string') await refreshByRef(body.externalId);
  return new Response(null, { status: 200 });
}
export { hint as POST, hint as PUT };
