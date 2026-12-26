'use server';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isOwner } from '@/lib/auth';
import { FIELDS, check, isTwo, readBanner, type Changes } from '@/lib/content';
import { PREVIEW } from '@/lib/page';
import { LANGS } from '@/lib/site';
import * as store from '@/lib/store';

export interface Reply { ok?: true; text?: string; errors?: Record<string, string> }
const OUT: Reply = { text: 'You’ve been logged out. Log in again in another tab, then come back here. What you typed is still here.' };
const STALE: Reply = { text: 'Someone saved changes after you opened this page. Copy what you typed, then reload the page.' };
const FIX: Reply = { text: 'Not saved yet. Check the fields marked in red.' };
const text = (f: FormData, k: string) => String(f.get(k) ?? ''), rev = (f: FormData) => Number(f.get('rev')) || 0;
const both = (f: FormData, k: string) => Object.fromEntries(LANGS.map(l => [l, text(f, `${k}|${l}`)]));

// Each action can be called from outside the page, so each one checks the login itself.
async function owner(work: () => Promise<Reply>): Promise<Reply> {
  if (!(await isOwner())) return OUT;
  const reply = await work();
  revalidatePath('/owner/site');
  return reply;
}
const after = (s: store.Saved, done: string): Reply => (s === 'ok' ? { ok: true, text: done } : STALE);

/** Saves the fields on one tab to the draft. Guests see nothing yet. */
export async function save(form: FormData): Promise<Reply> {
  return owner(async () => {
    const next: Changes = {}, errors: Record<string, string> = {};
    for (const f of FIELDS) {
      if (!form.has(isTwo(f) ? `${f.path}|en` : f.path)) continue;
      const r = check(f.path, isTwo(f) ? both(form, f.path) : text(form, f.path));
      if ('value' in r) next[f.path] = r.value;
      else for (const [l, e] of Object.entries(r.errors)) errors[l === 'one' ? f.path : `${f.path}|${l}`] = e;
    }
    if (Object.keys(errors).length) return { ...FIX, errors };
    return after(await store.saveDraft(next, rev(form), form.getAll('right').map(String)), 'Saved. Guests see it once you publish.');
  });
}
export async function publish(form: FormData): Promise<Reply> { return owner(async () => after(await store.publish(rev(form)), 'Published. Guests see it now.')); }
export async function discard(form: FormData): Promise<Reply> { return owner(async () => after(await store.discardDraft(rev(form)), 'Changes discarded.')); }
export async function restore(form: FormData): Promise<Reply> { return owner(async () => after(await store.restore(Number(form.get('id')), rev(form)), 'Restored.')); }

export async function saveBanner(form: FormData): Promise<Reply> {
  return owner(async () => {
    const r = readBanner({ ...Object.fromEntries(['kind', 'photo', 'from', 'to'].map(k => [k, text(form, k)])), ...Object.fromEntries(['title', 'text', 'button', 'alt'].map(k => [k, both(form, k)])),
      link: text(form, 'link') === 'other' ? text(form, 'address') || 'missing' : text(form, 'link') });
    if ('errors' in r) return { ...FIX, errors: r.errors };
    return (await store.saveBanner(text(form, 'id') || null, r.banner)) ? { ok: true } : { text: 'This banner was deleted in the meantime.' };
  });
}
export async function moveBanner(form: FormData): Promise<Reply> {
  return owner(async () => {
    const id = text(form, 'id'), to = text(form, 'to');
    if (to === 'publish') await store.publishBanner(id); else if (to === 'hide') await store.hideBanner(id); else if (to === 'delete') await store.deleteBanner(id);
    return { ok: true, text: to === 'publish' ? 'Banner published.' : to === 'hide' ? 'Banner taken down.' : 'Banner deleted.' };
  });
}
export async function upload(form: FormData): Promise<{ src: string } | { error: string }> {
  if (!(await isOwner())) return { error: OUT.text! };
  const file = form.get('file');
  return file instanceof File ? store.saveImage(new Uint8Array(await file.arrayBuffer())) : { error: 'Choose a photo.' };
}
export async function leavePreview() { (await cookies()).delete(PREVIEW); redirect('/owner/site'); }
