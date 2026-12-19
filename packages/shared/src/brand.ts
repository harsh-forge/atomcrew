/** The product name, in one place for every TypeScript app (D-31): AtomCrew (the working name was AgentOS). Change it
 *  together with backend/app/core/brand.py and the Tauri config (productName, identifier).
 *  Not derived from here on purpose: stored keys such as `agentos_thread_<user>` and internal event names. */
export const BRAND = {
  name: 'AtomCrew',
  tagline: 'agents you control',
  description: 'a multi-agent assistant for your inbox, calendar and research. Every action waits for your approval.',
} as const
