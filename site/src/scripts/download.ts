/**
 * Fills the Download section and the hero button from the latest release. Without script, or when GitHub cannot be
 * reached, the server-rendered links to the Releases page stay.
 */
import { PLATFORMS } from '../data/platforms'
import { RELEASES_API } from '../config'
import {
  detectPlatform,
  fetchReleases,
  filesFor,
  formatDate,
  formatSize,
  platformById,
  stableReleases,
  type PlatformFileLink,
  type Release,
} from './releases'

function fileLink({ label, asset }: PlatformFileLink, primary: boolean): HTMLAnchorElement {
  const link = document.createElement('a')
  link.className = primary ? 'file file--primary' : 'file'
  link.href = asset.browser_download_url
  const name = document.createElement('span')
  name.textContent = label
  const size = document.createElement('span')
  size.className = 'size'
  size.textContent = formatSize(asset.size)
  link.append(name, size)
  return link
}

function setText(selector: string, text: string): void {
  const node = document.querySelector<HTMLElement>(selector)
  if (node) node.textContent = text
}

function renderPlatforms(release: Release, mine: string | null): void {
  for (const platform of PLATFORMS) {
    const card = document.querySelector<HTMLElement>(`[data-platform="${platform.id}"]`)
    const box = card?.querySelector<HTMLElement>('[data-files]')
    if (!card || !box) continue
    const files = filesFor(release, platform)
    if (files.length === 0) continue // keep the Releases link
    box.replaceChildren(...files.map((file, index) => fileLink(file, platform.id === mine && index === 0)))
  }
}

function markMine(mine: string | null): void {
  const card = mine && document.querySelector<HTMLElement>(`[data-platform="${mine}"]`)
  if (!card) return
  card.classList.add('mine')
  card.querySelector<HTMLElement>('[data-mine]')?.removeAttribute('hidden')
}

function pointHeroAtInstaller(release: Release, mine: ReturnType<typeof detectPlatform>): void {
  const platform = platformById(mine)
  const first = platform && filesFor(release, platform)[0]
  const button = document.querySelector<HTMLAnchorElement>('#hero-download')
  if (!first || !button) return
  button.href = first.asset.browser_download_url
  button.textContent = `Download for ${platform.name}`
  setText('#hero-download-note', `${release.tag_name} · ${formatSize(first.asset.size)} · other platforms below`)
}

function renderStatus(current: Release, previous: Release | undefined): void {
  const status = document.querySelector<HTMLElement>('[data-release-status]')
  if (!status) return
  const notes = document.createElement('a')
  notes.href = current.html_url
  notes.textContent = 'release notes'
  status.replaceChildren(`Latest: ${current.tag_name}, ${formatDate(current)} · `, notes)
  if (previous) {
    const older = document.createElement('a')
    older.href = previous.html_url
    older.textContent = previous.tag_name
    status.append(' · previous: ', older)
  }
}

async function main(): Promise<void> {
  const mine = detectPlatform(navigator.userAgent, navigator.platform)
  markMine(mine)
  try {
    const [current, previous] = stableReleases(await fetchReleases(RELEASES_API))
    if (!current) {
      setText('[data-release-status]', 'The first release is being built. Check back soon.')
      return
    }
    renderPlatforms(current, mine)
    renderStatus(current, previous)
    pointHeroAtInstaller(current, mine)
  } catch (error) {
    setText('[data-release-status]', 'Could not reach GitHub. The links below open the Releases page.')
    console.error(error)
  }
}

void main()
