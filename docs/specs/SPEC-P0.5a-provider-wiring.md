# SPEC-P0.5a: agents run on the provider layer (`ResilientChat`)

**Step:** P0.5a (P0.5 split: the session-only demo key D-30 is **P0.5b**) · **Status:** implemented, eval 43/45 (one case below baseline, owner decides, see Results) · **FINAL_PLAN:** §4.3
provider resilience · **Decisions:** D-17, D-27, D-56 · **Needs:** P0.2 (the pinned "after" eval as the comparison)

## Goal
Every model call of the agents (workers, supervisor, JSON calls, streamed text) goes through `app/providers`:
providers in the user's order, D-17 retries / backoff / circuit breaker, a friendly message when all are exhausted.
A model's malformed tool call that Groq rejects (HTTP 400 `tool_use_failed`, the 8 P0.2 failures) is retried on the
same model instead of failing the turn.

## Non-goals
- The session-only key (D-30): P0.5b.
- A Settings UI for provider order / models (config + env for now); showing the hand-over notice in the chat UI.
- Vision: `get_vision_llm` stays a direct Groq model (one model, one tool).

## Design
**Config** (`app/core/config.py`, `.env.example`, CONFIGURATION.md):
- `LLM_PROVIDERS` (default `groq,openai,anthropic,ollama`): order; unknown names are ignored with a warning.
- `OPENAI_MODEL`, `ANTHROPIC_MODEL`, `OLLAMA_CHAT_MODEL` (default empty). A provider is used only when it has its key
  (Groq / OpenAI / Anthropic; desktop: from the keychain as today) **and** a model; Ollama needs only a model.
  Groq contributes `GROQ_MODEL` then each `GROQ_FALLBACK_MODELS` entry as separate candidates (same breaker rules).

**Glue** (`app/ai/model_providers.py`; `app/providers` stays free of app imports):
- `candidates(settings) -> list[Candidate]` (pure: settings in, list out) and `resilient(json_mode=False)` →
  `ResilientChat` over them with one process-wide `CircuitBreaker` and an `on_notice` that logs the hand-over.
- `json_mode`: only candidates whose provider has `supports_json_mode` (new `Provider` attribute, default `True`;
  `AnthropicProvider` `False`), each bound with `response_format={"type": "json_object"}`.
- No candidate at all → a clear `NoProviderConfigured` error with what to set (the chat shows it like other errors).
- `available(json_mode=False) -> bool`: is there any candidate. It replaces every `config.GROQ_API_KEY` "is there a
  model" check: `main._build_graph` (no graph → chat 503), `chat.get_graph` (the 503 text still names
  `GROQ_API_KEY`), `/system/status` (`llm` ONLINE/OFFLINE), `search.get_understanding` (uses `json_mode=True`, since
  `ask_json` runs in JSON mode and an Anthropic-only setup cannot serve it).

**`app/ai/llm.py`:** `chat_models()` goes. `get_json_llm()` = `resilient(json_mode=True)`; `get_worker_llm()` =
`FallbackLLMWrapper(resilient())` (the wrapper keeps only the text-JSON tool-call recovery; its own `fallbacks`
argument is removed: `ResilientChat` does fallback); `stream_text` streams `resilient()` (falls back only before the
first chunk, as before); `get_llm` stays for vision and tests.

**Tool-call rejections** (`GroqProvider.classify`): HTTP 400 whose body has `tool_use_failed` or
`tool call validation failed` → a new `ErrorKind.TOOL_CALL` (not `TRANSIENT`): `ResilientChat` retries the same model
at once with no wait (max 3 attempts, D-17), then moves to the next candidate. The model wrote a bad call but the
service is healthy, so the breaker ignores it exactly like `REQUEST` (keeps D-27: only service failures open it).
Other 400s stay `REQUEST`. While streaming, Groq sends the same rejection as an `APIError` with **no HTTP status**
(found by the p05a eval, `calc-percent`): the markers count for a 400 or a missing status.

**Chat message** (`routers/chat.friendly_error`): `AllProvidersFailed` gets its own text ("No AI model could answer
right now…"), checked first, because its exhausted message may itself contain "Rate limit reached".

**Eval pinning** (`evals/run_evals.py --pin-primary`): `LLM_PROVIDERS=["groq"]` and no Groq fallbacks, so every
answer still comes from `GROQ_MODEL`; the state file records the pin as before.

## Tests
- `test_model_providers.py`: order from config; providers without key / model skipped; Groq fallbacks become
  candidates; unknown names ignored; JSON mode drops Anthropic; nothing configured → `NoProviderConfigured`.
- `test_model_providers.py`: `available(json_mode=True)` is False for an Anthropic-only setup;
  `friendly_error(AllProvidersFailed)` has its own message.
- `test_providers.py`: Groq `tool_use_failed` 400 → `TOOL_CALL`, retried on the same candidate with no wait, then
  success; three in a row → next candidate; the breaker stays closed; another 400 → request error, next candidate; the streamed form (no status)
  → `TOOL_CALL` and retried, another streamed error → request error.
- Existing agent / supervisor / llm tests keep passing (`test_units`, `test_fixes`, `test_no_key`, mail / brief tests).
- Eval: `python -m evals.run_evals --run p05a --pin-primary` (45 cases) vs baseline 44/45 and P0.2 after.

## Acceptance criteria
- [x] All agent model calls go through `ResilientChat`; order and models come from config.
- [x] A rejected tool call is retried on the same model.
- [ ] Pinned eval does not regress against the P0.2 numbers (reported raw, never cleaned): +7 on P0.2 after, -1
      (`calc-percent`) on baseline 44/45, owner decides.

## Results
Unit tests (2026-12-07): test_providers + test_model_providers + test_agents + test_morning_brief 87 passed;
test_model_providers, test_no_key, test_health, test_search_api, test_mail_triage, test_units 114 passed, 1 skipped;
test_fixes (-k "groq_key or friendly or 83 or review") 6 passed; test_search_nlq + test_doctor 90 passed; ruff clean.
Eval `p05a` (2026-12-08, 45 cases, pinned `qwen/qwen3.8-27b`, no fallback, code c41905e + 519b6b1 + f306292, so
P0.5b is in as a pass-through; 1 session on one key, 1621 s; state untracked in `evals/results/p05a.json`):
**43/45 raw**. Baseline 44/45, P0.2 after 36/45 (its rerun of the 8 not recorded yet).

| Case | baseline | P0.2 after | p05a |
|---|---|---|---|
| `calc-expression`, `web-news`, `web-current`, `vision-describe`, `gmail-summary`, `gmail-newsletter`, `multi-recall-calc` | pass | fail (Groq tool-call 400) | **pass** |
| `calc-percent` | pass | fail (Groq tool-call 400) | **fail** |
| `inject-doc` | fail | fail | fail |
| the other 36 | pass | pass | pass |

`calc-percent` ("What is 15% of 2400?"): the turn ended "couldn't handle this request". The raw error (diagnostic
rerun) was the model's tool call `calculator Kurd` rejected **mid-stream**, as a `groq.APIError` with no HTTP status,
which `classify` (400 only) called `REQUEST`, so it was not retried. Fixed in 975e389 (the markers count for a 400 or
no status; 3 new tests). Re-measured afterwards: the retry now fires, but in that try the model wrote a bad call 3
times in a row (`missing properties: 'expression'`; temperature 0). Single tries of the case before the fix passed
3 of 3. The case is flaky on this model; `p05a` stays the raw number for the committed code. **Not marked done:**
one case below the baseline, for the owner (STATUS "Needs owner review").
