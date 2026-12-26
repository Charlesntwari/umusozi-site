'use client';
import { createContext, useContext, type ReactNode } from 'react';
import type { Info, Photo, Room } from '@/lib/site';
import type { Text } from '@/lib/text';

export interface Shared { t: Text; info: Info; rooms: Room[]; photos: Record<string, Photo>; preview: boolean; off: string[] }
const Context = createContext<Shared | null>(null);
export const ContentProvider = ({ value, children }: { value: Shared; children: ReactNode }) => <Context value={value}>{children}</Context>;
/** The site's content, for parts that run in the browser. */
export function useSite(): Shared {
  const c = useContext(Context);
  if (!c) throw new Error('useSite needs the guest site’s layout around it.');
  return c;
}
