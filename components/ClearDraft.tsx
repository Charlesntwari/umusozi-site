'use client';
import { useEffect } from 'react';
import { clearDraft } from './draft';
/** Once a booking is in, forget the details that were typed. */
export function ClearDraft() { useEffect(clearDraft, []); return null; }
