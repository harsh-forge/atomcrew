# SPEC-P7.4c: Desktop launch follow-up

**Step** P7.4c · **Status** draft · **FINAL_PLAN** §3, §4, §5, §11

## Goal

Show a useful catalog status after the repository move and make Groq setup personal. Open the app promptly, make
local features useful during startup, and show the assistant’s actual readiness through the bundled core visual.

## Non-goals

Publishing third-party extensions, changing the installer format, or replacing the Python backend. Full Health
history and diagnostic rules continue using their existing local data and service.

## User flows

1. Extensions fetches the index from the renamed organization. If the official index is missing, Available explains that the catalog is not published yet. Installed extensions remain usable. Other fetch failures show a friendly retry message.
2. Onboarding and Settings offer an empty Groq password field with a format hint. Saving writes the user's key to the OS keychain. Skipping leaves Groq unconfigured on a fresh account. An existing key that the user saved remains available.
3. On launch the bundled backend serves the existing readiness probe. Delay importing Google clients until a Google operation needs them.
4. Closing the window keeps the existing tray session. Opening AtomCrew again raises that window and reuses its backend.
   Tray Quit stops and reaps the backend before the shell exits. Backend restart requests are serialized with shutdown.
5. A failed attempt shows its cause while the launcher retries. Five consecutive failures end with a Retry button.
   A sustained healthy run resets the failure budget.
6. Home and Chat draw the bundled core even before any API client exists. The core is dim while offline, lights
   gradually while starting, and reaches full glow when the local backend is ready. Reduced motion shows still
   states. Chat controls that need the backend become available when it is ready.
7. During startup or a backend outage, Health shows the live system measurements Tauri can read locally. Once the
   local API becomes ready, the normal history and diagnostic cards are available.

## CRUD matrix and contract

The existing authenticated registry and settings endpoints retain their response shapes. The native Health preview
is read-only and uses a narrow typed Tauri command. It receives no paths, credentials, or parameters from the UI. The desktop Groq key is created, replaced, or removed via Settings or the CLI. Reads return only key status. Server provider configuration stays environment-based.

## Data model

The existing local keychain entry and databases suffice. No migration.

## Design, performance, and privacy

Recognize a missing official index using the HTTP status from the registry fetch. Keep release verification and custom registry support. Source the desktop Groq key from the OS keychain. Use existing core rendering and reduced-motion handling, local
assets, and the backend supervisor’s state. Separate the shell-ready core from expensive AI graph preparation.
Collect live Health data on demand outside the main UI thread, without starting a background polling service. Use isolated test data and avoid real provider requests. Compare startup readiness before and after any optimization.

## Tests and acceptance

- The official registry's 404 yields catalog guidance, while a configured override can still load.
- An inherited Groq key is ignored. A locally saved key continues to work. The empty UI field advertises the expected format.
- A repeat launch reuses the running app. Tray Quit during startup waits for child shutdown before allowing a new start.
- The supervisor stops repeated failures and carries the most recent failure reason into Restarting.
- Home and Chat show a local core with the expected visual state before and after readiness. Reduced-motion
  behavior and disabled controls during startup are preserved.
- Health displays an available native snapshot with the backend disconnected and keeps full diagnostics when connected.
- A desktop startup measurement reports first successful health response and the startup stage that changed.

## Measurement on Windows

Five alternating source runs per variant used an in-memory keychain and a temporary SQLite data root, with the
scheduler disabled and real API keys excluded. Median first successful health response went from 11.81 s to 10.72 s
(a 1.09 s reduction). A separate source smoke test got a valid handshake and health response on two consecutive
launches and both processes exited when their parent pipe closed. Windows installer timing is a separate check.
