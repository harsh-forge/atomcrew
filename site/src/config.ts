/**
 * Site-wide constants: the one place that names the GitHub repository and where the site is served.
 * The product name is not here: it comes from `shared/brand` (BRAND.name), like every other app in the workspace.
 */
import { BRAND } from 'shared/brand'

/** `owner/name` of the GitHub repository: releases, source links and the Pages URL all follow from it. */
export const REPO = 'harsh-forge/atomcrew'

const [OWNER, REPO_NAME] = REPO.split('/') as [string, string]

/** GitHub Pages serves a project site at https://<owner>.github.io/<repo>/. */
export const SITE_ORIGIN = `https://${OWNER}.github.io`
export const BASE_PATH = `/${REPO_NAME}`

export const REPO_URL = `https://github.com/${REPO}`
export const RELEASES_URL = `${REPO_URL}/releases`
export const RELEASES_API = `https://api.github.com/repos/${REPO}/releases?per_page=10`
export const ISSUES_URL = `${REPO_URL}/issues`

/** A file or folder on the default branch, for "read it on GitHub" links. */
export const repoFile = (path: string): string => `${REPO_URL}/blob/HEAD/${path}`
export const repoTree = (path: string): string => `${REPO_URL}/tree/HEAD/${path}`

export const PRODUCT = BRAND.name
export const TAGLINE = 'A local-first AI companion for your desktop'
export const DESCRIPTION =
  `${BRAND.name} runs a team of AI agents on your own computer: chat, file search, mail, watches and a morning brief. ` +
  'Every action that changes something waits for your approval. Open source, MIT.'
