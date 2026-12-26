import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { isOwner } from './auth';
import type { Content } from './content';
import { isLang, type Lang } from './site';
import { activeBanners, drafted, published } from './store';
import type { Text } from './text';

export const PREVIEW = 'umusozi_preview';
/** True when a logged-in owner is looking at the unpublished site. The cookie alone is not enough. */
export const previewing = cache(async () => (await cookies()).has(PREVIEW) && (await isOwner()));
/** The site's content, read once for each visit. */
export const getContent = cache(async (): Promise<Content> => ((await previewing()) ? drafted() : published()));
export const getBanners = cache(async () => activeBanners(await previewing()));

/** The language from the address, its words, and the rest of the content. */
export async function pageLang(params: Promise<{ lang: string }>): Promise<{ lang: Lang; t: Text; c: Content }> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const c = await getContent();
  return { lang, t: c.text[lang], c };
}
