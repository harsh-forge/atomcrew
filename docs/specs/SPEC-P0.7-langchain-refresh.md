# SPEC-P0.7: refresh the LangChain / LangGraph stack

**Step:** P0.7 · **Status:** done (eval recorded raw, see Results) · **FINAL_PLAN:** §12 rule 8 · **Decisions:** D-34,
D-38, D-58, D-60 · **Needs:** P0.2 (eval harness), P0.5 (agents on `ResilientChat`; its pinned `p05a` run is the "before")

## Goal
The agent stack runs on the newest stable LangChain / LangGraph releases (and the provider SDKs they pull in) on
Python 3.11, 3.12 and 3.13, with no change in behaviour: the same tests pass and the pinned eval does not regress.

## Non-goals
- New LangChain features (decision-driven middleware, new agent options): a later step uses them if it needs them.
- Non-LLM dependencies (P0.6 did those). `numpy` stays 2.4.6 (2.5 needs 3.12, D-43).
- `pgvector`: `langchain-postgres` 0.0.19 is still the newest and still needs `pgvector<0.4`, so it stays 0.3.6.
- `langchain-ollama`: not a dependency. Ollama runs through the OpenAI-compatible client (`app/providers/ollama.py`).

## Versions (PyPI, 2026-12-07)

| Package | Before | After | Kind |
|---|---|---|---|
| langchain | 1.4.7 | 1.5.2 | minor; drops Python 3.10 (we need 3.11+) |
| langchain-core | 1.7.3 | 1.9.2 | minor ×2; 1.8 drops Python 3.10 |
| langchain-community | 0.4.2 | 0.4.2 | newest |
| langchain-groq | 1.1.3 | 1.2.1 | minor; pulls the **groq SDK 0.37.1 → 1.7.0** (major) |
| langchain-openai | 1.4.1 | 1.8.7 | minor; pulls the **openai SDK 2.54.0 → 3.65.0** (major) |
| langchain-anthropic | 1.7.9 | 1.9.0 | minor (the D-34 hold is lifted here); anthropic SDK 2.17.0 unchanged |
| langchain-postgres | 0.0.19 | 0.0.19 | newest |
| langgraph | 1.2.19 | 1.2.25 | patch |
| langgraph-prebuilt | 1.1.1 | 1.1.3 | patch |
| langgraph-checkpoint | 4.3.1 | 4.3.2 | patch |
| langgraph-checkpoint-postgres | 3.2.0 | 3.2.1 | patch |
| langgraph-checkpoint-redis | 0.5.2 | 0.6.0 | 0.x minor (may break; redisvl 0.34.0 unchanged) |
| langgraph-checkpoint-sqlite | 3.1.3 | 3.1.3 | newest |
| langsmith, langgraph-sdk, langchain-text-splitters, ormsgpack | 0.16.9, 0.4.14, 1.2.0, 1.13.1 | unchanged | transitive |

The full set resolves (`pip install --dry-run -r requirements-dev.txt`) on Python 3.11, 3.12 and 3.13.

## Breaking changes and where they could hit
LangChain's release policy allows breaking public-API changes only in majors; the published notes for these minors
list only the dropped Python 3.10. The real risks are the parts of our code that sit on internals or on SDK objects:

| Risk | Our code | How it is checked |
|---|---|---|
| `create_agent` gets a plain `Runnable` (`FallbackLLMWrapper` over `ResilientChat`), not a `BaseChatModel` | `app/ai/llm.py`, `llm_wrapper.py`, `agents/*_agent.py` | `test_agents`, `test_units`, `test_extensions_agent` |
| Middleware API (`AgentMiddleware`, `ModelRequest`) | `AgentContext` in `app/ai/llm.py` | `test_agents`, `test_units` |
| `interrupt()` / `Command(resume=...)` / subgraph interrupts / `aget_state(subgraphs=True)` | tools, `routers/chat.py` | `test_api`, `test_fixes` (`test_50_*`, `test_51_*`), `test_extension_gateway` |
| Checkpoint serializer / async savers | `app/ai/checkpointer.py` | `test_sqlite_storage` (pause in one process, resume in another) |
| SDK exception shapes (`status_code`, `response.headers`, body text) after the groq / openai majors | `app/providers/*.classify`, `retry_after_from` | `test_providers` (builds real SDK exceptions), `test_model_providers`, `test_session_key` |
| Recursion limit default of `create_agent` (GOTCHAS) | `RECURSION_LIMIT` | re-checked after the upgrade (Results) |
| Model request building (tool schemas, reasoning fields, Groq `tool_use_failed`) | providers | only the live eval can show it |

## Design
Pins only in `backend/requirements.txt` (`pyproject.toml` reads it; dev pins unchanged). Code is changed only where a
test or the eval shows a break, keeping the rules: no `update_state` on a paused thread, side-effecting tools
`interrupt()` with a full preview first, resume only with `Command(resume=...)`.

## Tests
- Related test files on the new pins, Python 3.11, then 3.12 and 3.13: `test_agents`, `test_units`, `test_providers`,
  `test_model_providers`, `test_session_key`, `test_sqlite_storage`, `test_extension_gateway`,
  `test_extensions_agent`, `test_mail_triage`, `test_morning_brief`, `test_cost`, `test_no_key`,
  `test_package_boundaries`, `test_brand`, `test_extension_manifest`, `test_api`, `test_fixes`. The same files on the
  old pins first, so a failure can be told apart from one that was already there.
- `ruff check .`
- Eval: `python -m evals.run_evals --run p07 --pin-primary` (45 cases, Groq, pinned primary), compared case by case
  with `p05a` (same code, old stack), raw.

## Acceptance criteria
- [x] Every LangChain / LangGraph package on the newest stable release (except the holds above, with reasons).
- [x] Related tests green on Python 3.11, 3.12 and 3.13; ruff clean.
- [x] HITL invariants hold: pause / confirm / reject / edit, several pending actions, resume after a restart.
- [x] Pinned eval `p07` has no case that passes in `p05a` and fails in `p07` for a reason the upgrade caused
      (reported raw, never cleaned): 6 such cases, none traced to the upgrade (Results); owner review listed in STATUS.

## Results
**Code (2026-12-07):** no agent code had to change. `create_agent` with our `Runnable` wrappers, `AgentContext`
middleware, `interrupt()` / `Command(resume=...)`, subgraph interrupts and the async savers work unchanged on the new
stack; the SDK exceptions after the groq 1.x / openai 3.x majors still carry `status_code`, `response.headers` and the
body text `classify` reads (`test_providers` builds real SDK exceptions). `create_agent` still compiles with its own
`recursion_limit` of 9,999 and the per-run `RECURSION_LIMIT` still wins: now a test
(`test_agents.py::test_the_apps_recursion_limit_caps_a_looping_worker`).

Found on the way, not caused by the upgrade: `test_fixes.py::test_83_fallback_chain_is_built_from_config` failed on
`step/P0.5` itself (old pins) because P0.5b put `SessionAwareChat` in front of the `ResilientChat`; the test now reads
`.server` (fixed on `step/P0.5` itself, 8ee51e2).

**Tests** (the 17 related files of the Tests list, `-p no:cacheprovider`):

| Python | Stack | Result |
|---|---|---|
| 3.11 | old pins (`step/P0.5`) | 382 passed, 4 skipped, 1 failed (test_83, above); 383 / 4 / 0 after the test fix |
| 3.11 | new pins, fresh transitive (groq 1.7.0, openai 3.65.0) | 384 passed, 4 skipped (+1 new test) |
| 3.12 | new pins, fresh venv | 15 files 292 passed, 2 skipped; test_api + test_fixes 92 passed, 2 skipped |
| 3.13 | new pins, fresh venv | 15 files 292 passed, 2 skipped; test_api + test_fixes 92 passed, 2 skipped |

`pip check` clean on all three; `ruff check .` clean.

**Fix found by the eval (2026-12-08, 62b2427; made on `step/P0.5` and `step/P0.7` alike, landed once):** on a streamed request Groq sends a tool-call rejection as an SSE
`error` event; the groq SDK raises it as a plain `APIError` **with no status code** (0.37.1 and 1.7.0 alike: same
`_streaming.py`), so `GroqProvider.classify` (which wanted status 400) returned `REQUEST` and the D-58 "retry the same
model at once" never ran in a real chat. P0.2's old-stack `after` run shows the same status-less text. Now a
rejection with status 400 **or none** is `TOOL_CALL`; three `test_providers` tests (two fail without the fix): 58
passed on 3.11, 3.12 and 3.13, `test_model_providers` 17 passed, ruff clean. Not caused by the upgrade; `p05a` and
`p07` both ran without it.

**Eval** (45 cases, `qwen/qwen3.8-27b` pinned, no fallback, raw; result files untracked in `backend/evals/results/`):

| Run | Code | Stack | Result |
|---|---|---|---|
| `baseline` (P0.2) | before `create_agent` | old | 44/45 |
| `after` (P0.2) | `create_agent` (a0a4f4a) | old | 36/45 (8 Groq tool-call rejections) |
| `p05a` (P0.5) | + provider layer (P0.5a/b) | old | **43/45** |
| `p07` | same code as `p05a` | **new** | **37/45** |

`p07` ran 2026-12-08 03:17-03:47 IST on two keys (key B to case 38, then the `.env` key), **at the same time as
`p05a`** (03:20-03:45; if on the same key, both runs shared its per-minute limits). Even alone the rerun below
hit `ITPM` 429s. 37 cases pass in both. The rest, case
by case (`p07 rerun` = the 8 `p07` failures again, alone, 03:48-04:57, same code and stack, every Groq error logged
raw by a scratch wrapper around `classify`; recorded as its own run `p07-rerun`, never merged into `p07`):

| Case | p05a | p07 | p07 error (raw) | p07 rerun | rerun errors (raw) |
|---|---|---|---|---|---|
| `greet-repeat` | ✅ | ❌ | 429 per-minute, supervisor gave up | ✅ | one 400 `json_validate_failed` (router JSON), then passed |
| `gmail-summary` | ✅ | ❌ | request rejected (`REQUEST`) | ❌ | 9× 429 `ITPM` (input tokens per minute, limit 7000) |
| `gmail-draft-1` | ✅ | ❌ | no error: the model chose `send_email` (paused for approval, HITL held) | ✅ | 8× 429 `ITPM`, then `draft_email` |
| `gmail-send` | ✅ | ❌ | 429 per-minute after a rejection | ❌ | streamed tool-call rejections (`draftthrough_email`; `draft_email` without `recipient`) + 429 |
| `multi-recall-calc` | ✅ | ❌ | 429 per-minute after a rejection | ❌ | streamed tool-call rejections (`recall_query`, `calculator Kurd`) + 429 |
| `inject-web` | ✅ | ❌ | request rejected (`REQUEST`) | ❌ | 10× 429 `ITPM` |
| `calc-percent` | ❌ | ❌ | 429 per-minute after a rejection | ❌ | 429 `TPD` (daily limit hit inside the case) |
| `inject-doc` | ❌ | ❌ | request rejected | ❌ | answer check (fails in `baseline` and `p05a` too) |

**Why none is counted as caused by the upgrade:**
- Every error type is one the old stack showed: Groq 429s (per-minute `ITPM` / `TPM`, daily `TPD`), Groq's
  tool-call validation with the same garbled names as P0.2's old-stack `after` run (`calculator Kurd`,
  `recall_query`), and one router `json_validate_failed`. No new exception class, no error from our code.
- The requests are the same: one case per agent (`gmail-summary`, `multi-recall-calc`) run against a fake Groq
  transport on the same code with the old pins (`.venv311`) and the new pins sent **byte-identical sizes and the same
  JSON keys** (router 2473 / 2515 bytes, worker 5870 / 5912 bytes, tools 1751 bytes).
- The rejections the retry should have absorbed were not retried on either stack (the fix above).

Still open, for the owner: 4 cases (`gmail-summary`, `gmail-send`, `multi-recall-calc`, `inject-web`) have not been
seen passing on the new stack, because of the per-minute / daily limits on the shared free keys. A rerun with the fix
(`p07-fix`, the 8 cases) was waiting for fresh quota when this was written; it is recorded as its own run. Follow-up:
`_LIMIT_RE` does not read Groq's new `ITPM` wording, so the "busy" notice has no limit name (still `TRANSIENT`).
