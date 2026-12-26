import { notFound } from 'next/navigation';
import { isLang, type Lang } from './site';
import { T, type Text } from './text';
/** The language from the address, and its words. */
export async function pageLang(params: Promise<{ lang: string }>): Promise<{ lang: Lang; t: Text }> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return { lang, t: T[lang] };
}
