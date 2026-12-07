/** The visitor's own Groq key on the shared demo (SPEC-P0.5b, D-30): kept in this tab's memory only, never in
 *  localStorage or sessionStorage, so a reload or a closed tab forgets it. The API client reads it per chat request. */
import { useSyncExternalStore } from 'react'

/** Groq keys start with this; the server checks the full format. */
export const GROQ_KEY_PREFIX = 'gsk_'

let current: string | null = null
const listeners = new Set<() => void>()

export const getSessionKey = (): string | null => current

/** Sets the key (`null` or blank forgets it) and tells subscribed components. */
export function setSessionKey(key: string | null): void {
  current = key?.trim() || null
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useSessionKey = (): string | null => useSyncExternalStore(subscribe, getSessionKey)
