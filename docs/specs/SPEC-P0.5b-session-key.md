# SPEC-P0.5b: session-only Groq key on the shared demo

**Step:** P0.5b · **Status:** implemented · **FINAL_PLAN:** §4.3 provider resilience · **Decisions:** D-19, D-30,
D-59 · **Needs:** P0.5a (agents on `ResilientChat`)

## Goal
A visitor of the shared web demo who has used up the daily allowance pastes their own Groq key once and keeps
chatting in that tab. The key is used only for their own requests and is never
stored, logged, traced or checkpointed.

## Non-goals
- Other providers' keys (OpenAI / Anthropic need a model choice too; the demo runs on Groq). Later, if asked.
- Desktop mode: keys live in the OS keychain there (P2.x); the feature is off and the UI never shows it.
- Vision (`get_vision_llm`), Morning Brief, mail triage and search understanding keep the server key: they are not
  chat turns, and vision stays a direct Groq model (SPEC-P0.5a non-goal).

## User flows (end to end)
1. Out of quota → the banner shows "Use your own Groq key in this tab" (only when `/system/usage` says
   `session_keys: true`) → the visitor pastes `gsk_…` → the key is kept in a JS variable (not localStorage /
   sessionStorage) → the composer comes back with "Using your Groq key in this tab · Forget it".
2. Each `/chat/stream` and `/chat/approve` request carries `X-Groq-Session-Key`. The backend skips the daily quota
   (the per-minute limit stays), runs the turn on the visitor's key only, with LangSmith tracing off.
3. Bad key: Groq answers 401 → the chat shows "Groq did not accept your key. Check it, or forget it to use the
   shared allowance." Malformed header → 400 "That does not look like a Groq key." (the key is never echoed).
4. Server has the feature off (`SESSION_KEYS_ENABLED=false`, the default, and always in desktop mode) → the header
   is refused with 400 "This server does not accept personal keys." and the UI never offers it.
5. Reload / close the tab → the key is gone.

## CRUD matrix
| Entity | Create | Read | Update | Delete | Who / scope |
|---|---|---|---|---|---|
| Session key | typed in the tab | sent per chat request | retype | Forget / reload | the tab only; never server-side |

## Contract
- Header `X-Groq-Session-Key` on `POST /api/v1/chat`, `/chat/stream`, `/chat/approve`: `gsk_` + 20–200 of
  `[A-Za-z0-9_-]`. 400 on a bad value or when the feature is off. Other endpoints ignore it.
- `GET /api/v1/system/usage` adds `session_keys: bool`.
- `api-client`: `ClientConfig.sessionKey?: () => string | null`; the chat service sends it as the header on
  `stream` and `approve` only. `Http.send` / `Http.post` take optional extra headers.

## Data model
None. Nothing is written anywhere.

## Design
- `app/core/config.py`: `SESSION_KEYS_ENABLED` (default `false`; forced off in desktop mode).
- `app/ai/model_providers.py`:
  - `use_session_key(key)`: context manager setting a `ContextVar` for the current task (copied into LangGraph's
    worker threads by LangChain's executor), and turning LangSmith tracing off for that block
    (`langsmith.tracing_context(enabled=False)`).
  - `resilient()` returns `SessionAwareChat`: the server `ResilientChat` (built once, as in P0.5a), and, when a
    session key is set, a per-call `ResilientChat` over the visitor's Groq candidates only (`GROQ_MODEL` + fallbacks,
    same JSON-mode filter) with its **own** throwaway `CircuitBreaker`, so a visitor's bad or exhausted key never
    opens the breaker that every other visitor shares. `bind_tools` / `bind` / `with_structured_output` are recorded
    and replayed on the per-call chat.
  - `rejected_session_key(exc) -> bool`: an `AllProvidersFailed` whose notices are all `ErrorKind.AUTH`.
- `app/routers/chat.py` (parse / delegate only): a `session_groq_key` dependency validates the header; the three
  endpoints wrap the graph run in `use_session_key(...)`; `friendly_error` gets the rejected-key text.
- `app/core/ratelimit.py`: `count_message` skips the daily quota when a valid session key came with the request;
  `usage_today` reports `session_keys`.
- Frontend: `src/lib/sessionKey.ts` (in-memory store with subscribe, for `useSyncExternalStore`); `api.ts` passes it
  as `sessionKey`; `ChatPanel` shows the form in the quota banner and the "using your key" line.

## Concurrency, caching, performance
The `ContextVar` is per task, so concurrent visitors never see each other's key. A per-call `ResilientChat` builds
one `ChatGroq` per candidate per model call (cheap object construction, no I/O); the server path is unchanged.

## Security and privacy
- The key travels only in a header over HTTPS, never in the body, `RunnableConfig`, checkpoints, the audit log,
  metrics or logs; a malformed value is never echoed. LangSmith is off for those runs.
- User identity and scoping are unchanged (`get_current_user`); the key only chooses who pays for the model call.
- Off unless the operator turns it on; never in desktop mode.

## Tests
- `test_session_key.py`: header validation (bad format → 400, feature off → 400, no header → normal path); daily
  quota skipped with a key, enforced without; `use_session_key` gives a chat over the visitor's key only, with its
  own breaker, and tracing off inside the block, restored after; bindings replayed; no key → the server chat;
  `rejected_session_key` true only for all-AUTH failures; the friendly text; `/system/usage` reports the flag; the
  key never appears in the graph config.
- `api-client` `client.test.ts`: the header goes on `stream` / `approve` only, and not when no key is set.
- `ChatPanel.test.tsx`: the banner offers the key only when `session_keys`; entering one brings the composer back;
  Forget restores the banner.

## Acceptance criteria
- [x] A visitor's key answers their chat turns, past the daily quota, and nobody else's.
- [x] The key is never stored, logged, traced or put in `RunnableConfig` / checkpoints.
- [x] A bad key gets a clear message and does not open the shared breaker.
- [x] Off by default and always off in desktop mode; the UI offers it only when on.

## Results
See the STATUS Done log row for the test runs.
