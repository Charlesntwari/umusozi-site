// MTN MoMo Collections: https://momodeveloper.mtn.co.rw
// Runs on the server only. The keys must never reach the browser.
export type Outcome = { state: 'pending' | 'successful' | 'failed'; reason?: string };

const env = (k: string) => process.env[k]?.trim() || '';
const cfg = () => ({
  base: env('MOMO_BASE_URL') || 'https://sandbox.momodeveloper.mtn.co.rw',
  target: env('MOMO_TARGET_ENVIRONMENT') || 'sandbox',
  currency: env('MOMO_CURRENCY') || 'EUR', // MTN's test environment only accepts EUR
  key: env('MOMO_SUBSCRIPTION_KEY'), user: env('MOMO_API_USER'), secret: env('MOMO_API_KEY'), callback: env('MOMO_CALLBACK_URL'),
});
export const momoReady = () => { const c = cfg(); return !!(c.key && c.user && c.secret); };

export const momoIsTest = () => cfg().target === 'sandbox';

/** MTN answered, and the answer was no. Anything else, such as a timeout, leaves the payment open. */
export class MomoRejected extends Error {}

let token: { value: string; until: number } | null = null;
export const forgetToken = () => { token = null; };
async function bearer() {
  if (token && token.until > Date.now()) return token.value;
  const c = cfg();
  const res = await fetch(`${c.base}/collection/token/`, {
    method: 'POST', signal: AbortSignal.timeout(15_000), cache: 'no-store',
    headers: { Authorization: 'Basic ' + Buffer.from(`${c.user}:${c.secret}`).toString('base64'), 'Ocp-Apim-Subscription-Key': c.key },
  });
  if (!res.ok) throw new MomoRejected(`MTN refused the sign-in (${res.status}). Check the MOMO_ keys.`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: body.access_token, until: Date.now() + (body.expires_in - 60) * 1000 };
  return token.value;
}
const headers = async () => ({ Authorization: `Bearer ${await bearer()}`, 'Ocp-Apim-Subscription-Key': cfg().key, 'X-Target-Environment': cfg().target });

/** Asks the guest's phone to approve a payment. `id` is our payment id, reused as MTN's reference. */
export async function requestToPay(p: { id: string; amount: number; phone: string; ref: string }) {
  const c = cfg();
  const res = await fetch(`${c.base}/collection/v1_0/requesttopay`, {
    method: 'POST', signal: AbortSignal.timeout(15_000), cache: 'no-store',
    headers: { ...(await headers()), 'Content-Type': 'application/json', 'X-Reference-Id': p.id, ...(c.callback && { 'X-Callback-Url': c.callback }) },
    body: JSON.stringify({ amount: String(p.amount), currency: c.currency, externalId: p.ref, payer: { partyIdType: 'MSISDN', partyId: '250' + p.phone.slice(1) }, payerMessage: `Deposit ${p.ref}`, payeeNote: `Deposit ${p.ref}` }),
  });
  if (res.status >= 400 && res.status < 500 && res.status !== 409) throw new MomoRejected(`MTN refused the payment request (${res.status})`);
  if (!res.ok && res.status !== 409) throw new Error(`MTN had a problem (${res.status})`);
}

/** MTN's callbacks carry no signature, so this check is the only thing that decides whether money arrived. */
export async function checkPayment(id: string): Promise<Outcome> {
  const res = await fetch(`${cfg().base}/collection/v1_0/requesttopay/${id}`, { headers: await headers(), signal: AbortSignal.timeout(15_000), cache: 'no-store' });
  if (!res.ok) return { state: 'pending' };
  const body = (await res.json()) as { status?: string; reason?: unknown };
  const reason = typeof body.reason === 'string' ? body.reason : body.reason ? JSON.stringify(body.reason) : undefined;
  return body.status === 'SUCCESSFUL' ? { state: 'successful' } : body.status === 'FAILED' ? { state: 'failed', reason } : { state: 'pending' };
}
