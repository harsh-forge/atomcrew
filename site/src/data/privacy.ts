export interface PrivacyPoint {
  label: string
  title: string
  body: string
}

/** The local-first promises, each backed by how the app is built (PRIVACY.md, docs/SECURITY.md). */
export const PRIVACY_POINTS: readonly PrivacyPoint[] = [
  {
    label: 'On your PC',
    title: 'Your data stays on your computer',
    body:
      'Chats, approvals, mail triage, search indexes, screen time and settings live in a data folder in your home ' +
      'directory. No account, no telemetry, no server of ours.',
  },
  {
    label: 'In the keychain',
    title: 'Keys never sit in a plain file',
    body:
      'AI provider keys and Google sign-in tokens go to the OS keychain: Windows Credential Manager, macOS ' +
      'Keychain or Secret Service on Linux.',
  },
  {
    label: 'Approval first',
    title: 'Nothing happens behind your back',
    body:
      'Sending mail, creating events, saving memories and running code pause for your approval with a full ' +
      'preview. Text inside mail and web pages is treated as data, never as instructions.',
  },
]
