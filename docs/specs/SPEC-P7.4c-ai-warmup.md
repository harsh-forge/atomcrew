# SPEC-P7.4c: Desktop AI warm-up

**Step** P7.4c · **FINAL_PLAN** §3, §4

## Goal

Desktop can answer health and local data requests while the configured AI graph is building. The first Chat request
waits for the same graph that was started during launch.

## Flows and contract

- The desktop opens its database, checkpointer, and enabled local services before accepting requests. It builds the
  AI graph once per lifespan in a worker thread. Health retains its existing response. Concurrent Chat requests
  await the same build and use the existing token, user, and checkpointer.
- If there is no configured model or initialization fails, the existing Chat 503 response still applies.
- Web/server startup keeps synchronous graph initialization. The HTTP routes, data, and keychain contracts stay the same.
- Shutdown waits for in-progress construction before closing its dependencies. Cancellation of a Chat request
  does not cancel the shared build.

## Verification

- Exercise health during a pending graph build, concurrent Chat dependency requests, cancellation of one waiter,
  graph failure, and unchanged server startup using a fake builder in isolated tests.
- Measure health response latency with the same fake build delay in desktop and server startup paths.
