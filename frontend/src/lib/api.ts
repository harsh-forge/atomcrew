/** The web app's one API client (SPEC-P1.2b): the shared `api-client` with the URL from the build env, the JWT from
 *  localStorage, a 401 turned into the app-wide logout event that `AuthProvider` listens for, and the visitor's
 *  in-memory Groq key for chat requests (SPEC-P0.5b). */
import { type ClientConfig, createApiClient } from 'api-client'

import { API_BASE_URL } from '../env'
import { getSessionKey } from './sessionKey'

/** Stored key and event name stay as they were: existing sessions keep working (not derived from the brand). */
export const TOKEN_KEY = 'access_token'
export const AUTH_LOGOUT_EVENT = 'agentos:logout'

interface WebDeps {
  /** Base URL including `/api/v1`. */
  baseUrl: string
  storage: Pick<Storage, 'getItem'>
  events: EventTarget
  sessionKey?: () => string | null
}

/** A wrong password is a 401 too; only a rejected session ends it. */
const endsSession = (endpoint: string) => !endpoint.startsWith('/auth/login')

export function webClientConfig({ baseUrl, storage, events, sessionKey }: WebDeps): ClientConfig {
  return {
    baseUrl: () => baseUrl,
    token: () => storage.getItem(TOKEN_KEY),
    sessionKey,
    onUnauthorized: (endpoint) => {
      if (endsSession(endpoint)) events.dispatchEvent(new Event(AUTH_LOGOUT_EVENT))
    },
  }
}

export const api = createApiClient(
  webClientConfig({ baseUrl: API_BASE_URL, storage: localStorage, events: window, sessionKey: getSessionKey }),
)
