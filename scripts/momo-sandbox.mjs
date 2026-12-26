// Makes the test user and key that MTN's test environment needs, and saves them in .env.local.
// First put MOMO_SUBSCRIPTION_KEY (the Collections "primary key" from MTN's developer site) in .env.local.
import { randomUUID } from 'node:crypto';
import { appendFileSync } from 'node:fs';

try { process.loadEnvFile('.env.local'); } catch { /* the check below explains what is missing */ }
const key = process.env.MOMO_SUBSCRIPTION_KEY, base = process.env.MOMO_BASE_URL || 'https://sandbox.momodeveloper.mtn.co.rw';
const stop = text => { console.error(text); process.exit(1); };
if (!key) stop('Add MOMO_SUBSCRIPTION_KEY to .env.local first.');
if (process.env.MOMO_API_USER) stop('.env.local already has MOMO_API_USER. Remove the MOMO_API_ lines to make a new one.');

const user = randomUUID(), auth = { 'Ocp-Apim-Subscription-Key': key };
const made = await fetch(`${base}/v1_0/apiuser`, { method: 'POST', headers: { ...auth, 'X-Reference-Id': user, 'Content-Type': 'application/json' }, body: JSON.stringify({ providerCallbackHost: process.env.MOMO_CALLBACK_URL ? new URL(process.env.MOMO_CALLBACK_URL).host : 'example.com' }) });
if (made.status !== 201) stop(`MTN refused to make a test user (${made.status}). Check that the key is for Collections.`);
const res = await fetch(`${base}/v1_0/apiuser/${user}/apikey`, { method: 'POST', headers: auth });
if (!res.ok) stop(`MTN refused to make a test key (${res.status}).`);
appendFileSync('.env.local', `\nMOMO_API_USER=${user}\nMOMO_API_KEY=${(await res.json()).apiKey}\n`);
console.log('Saved in .env.local. Restart the site: deposits now use MTN\'s test environment.');
