import { REPO_URL } from '../config'

export interface NavLink {
  label: string
  /** Site path (gets the base path) or an absolute URL. */
  href: string
  external?: boolean
  /** Also shown in the docs header (the docs add their own GitHub icon). */
  inDocsHeader?: boolean
}

export const NAV_LINKS: readonly NavLink[] = [
  { label: 'Features', href: '/#features', inDocsHeader: true },
  { label: 'Tour', href: '/#tour' },
  { label: 'Docs', href: '/docs/' },
  { label: 'Download', href: '/#download', inDocsHeader: true },
  { label: 'GitHub', href: REPO_URL, external: true },
]
