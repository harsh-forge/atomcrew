/**
 * Release data from the GitHub Releases API, read in the browser so a new release needs no site redeploy.
 * Pure functions only (no DOM): download.ts renders them. release.yml keeps the newest two releases on GitHub.
 */
import { PLATFORMS, type Platform, type PlatformId } from '../data/platforms'

export interface ReleaseAsset {
  name: string
  size: number
  browser_download_url: string
}

export interface Release {
  tag_name: string
  html_url: string
  draft: boolean
  prerelease: boolean
  published_at: string | null
  created_at: string
  assets: readonly ReleaseAsset[]
}

export interface PlatformFileLink {
  label: string
  asset: ReleaseAsset
}

/** Published app releases (tags `v…`), newest first as the API returns them. */
export function stableReleases(releases: readonly Release[], count = 2): Release[] {
  return releases.filter((r) => !r.draft && !r.prerelease && r.tag_name.startsWith('v')).slice(0, count)
}

export function filesFor(release: Release, platform: Platform): PlatformFileLink[] {
  return platform.files.flatMap(({ suffix, label }) =>
    release.assets.filter((asset) => asset.name.endsWith(suffix)).map((asset) => ({ label, asset })),
  )
}

/** The visitor's desktop OS, or null on phones, tablets and anything unknown. */
export function detectPlatform(userAgent: string, platformHint = ''): PlatformId | null {
  const ua = `${platformHint} ${userAgent}`.toLowerCase()
  if (/iphone|ipad|ipod|android/.test(ua)) return null
  if (ua.includes('win')) return 'windows'
  if (ua.includes('mac')) return 'mac'
  if (ua.includes('linux') || ua.includes('x11')) return 'linux'
  return null
}

export function platformById(id: PlatformId | null): Platform | undefined {
  return PLATFORMS.find((p) => p.id === id)
}

export function formatSize(bytes: number): string {
  return bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`
}

export function formatDate(release: Release): string {
  return new Date(release.published_at ?? release.created_at).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export async function fetchReleases(url: string, fetchImpl: typeof fetch = fetch): Promise<Release[]> {
  const response = await fetchImpl(url, { headers: { Accept: 'application/vnd.github+json' } })
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`)
  return (await response.json()) as Release[]
}
