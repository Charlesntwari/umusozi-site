// What the guest has typed so far. It stays in this browser tab and is gone when the tab closes.
import type { Network } from '@/lib/rules';

export interface Draft { name: string; phone: string; email: string; note: string; pickup: boolean; pay: 'now' | 'later'; net: Network; momo: string }
export const EMPTY: Draft = { name: '', phone: '', email: '', note: '', pickup: false, pay: 'now', net: 'mtn', momo: '' };
const KEY = 'umusozi-draft';
export function loadDraft(): Draft {
  try { return { ...EMPTY, ...(JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Partial<Draft>) }; } catch { return EMPTY; }
}
export function saveDraft(d: Draft) { try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch { /* private window: the form still works */ } }
export const clearDraft = () => { try { sessionStorage.removeItem(KEY); } catch { /* nothing to clear */ } };
