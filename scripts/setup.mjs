// Runs before `npm run dev`. The first time, it makes .env.local with a password for the owner's page.
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';

if (!existsSync('.env.local')) {
  const password = randomBytes(9).toString('base64url');
  writeFileSync('.env.local', `# Private. Never commit or share this file.\nOWNER_PASSWORD=${password}\nSESSION_SECRET=${randomBytes(32).toString('hex')}\n`, { mode: 0o600 });
  console.log(`\n  Owner's page: http://localhost:3000/owner\n  Password: ${password}   (kept in .env.local)\n`);
}
