import { ApiError, errorMessage } from './errors'

/** Everything the client needs from its host app, injected (web: env URL + localStorage token; desktop: the
 *  sidecar's URL + in-memory token). Functions, so a changed token or port is picked up on the next request. */
export interface ClientConfig {
  /** Base URL including `/api/v1`, without a trailing slash. */
  baseUrl: () => string
  token: () => string | null
  /** Called on a 401 for a request that carried a token (session expired or revoked). */
  onUnauthorized?: (endpoint: string) => void
  /** The visitor's own Groq key on the shared demo (SPEC-P0.5b): sent with chat requests only. */
  sessionKey?: () => string | null
  fetch?: typeof fetch
}

/** Request-specific headers on top of the auth / content-type ones. */
export type ExtraHeaders = Readonly<Record<string, string>>

export interface Http {
  get<T>(endpoint: string): Promise<T>
  post<T>(endpoint: string, body?: unknown, headers?: ExtraHeaders): Promise<T>
  patch<T>(endpoint: string, body?: unknown): Promise<T>
  put<T>(endpoint: string, body?: unknown): Promise<T>
  delete<T>(endpoint: string): Promise<T>
  /** A raw authenticated request (streaming); 401 handling and errors are still applied. */
  send(method: string, endpoint: string, body?: unknown, headers?: ExtraHeaders): Promise<Response>
}

export function createHttp(config: ClientConfig): Http {
  const doFetch = config.fetch ?? ((input, init) => fetch(input, init))

  const headersFor = (body: unknown, extra: ExtraHeaders = {}): Headers => {
    const headers = new Headers(extra)
    const token = config.token()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    const isForm = body instanceof FormData || body instanceof URLSearchParams
    if (body !== undefined && !isForm) headers.set('Content-Type', 'application/json')
    return headers
  }

  const encode = (body: unknown): BodyInit | undefined => {
    if (body === undefined) return undefined
    if (body instanceof FormData || body instanceof URLSearchParams) return body
    return JSON.stringify(body)
  }

  const send = async (method: string, endpoint: string, body?: unknown, extra?: ExtraHeaders): Promise<Response> => {
    const hadToken = Boolean(config.token())
    const response = await doFetch(`${config.baseUrl()}${endpoint}`, {
      method,
      headers: headersFor(body, extra),
      body: encode(body),
    })
    if (response.status === 401 && hadToken) config.onUnauthorized?.(endpoint)
    if (!response.ok) throw new ApiError(response.status, await errorMessage(response))
    return response
  }

  const json = async <T>(method: string, endpoint: string, body?: unknown, extra?: ExtraHeaders): Promise<T> =>
    (await send(method, endpoint, body, extra)).json() as Promise<T>

  return {
    get: (endpoint) => json('GET', endpoint),
    post: (endpoint, body, headers) => json('POST', endpoint, body ?? {}, headers),
    patch: (endpoint, body) => json('PATCH', endpoint, body ?? {}),
    put: (endpoint, body) => json('PUT', endpoint, body ?? {}),
    delete: (endpoint) => json('DELETE', endpoint),
    send,
  }
}
