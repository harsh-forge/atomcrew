/** Which release files belong to which OS. Updater files (.sig, latest.json) never match a suffix here. */
export type PlatformId = 'windows' | 'mac' | 'linux'

export interface PlatformFile {
  suffix: string
  label: string
}

export interface Platform {
  id: PlatformId
  name: string
  /** One line under the name, before the release is loaded. */
  summary: string
  files: readonly PlatformFile[]
}

export const PLATFORMS: readonly Platform[] = [
  {
    id: 'windows',
    name: 'Windows',
    summary: '64-bit installer. Updates itself, signature-checked.',
    files: [
      { suffix: '-setup.exe', label: 'Installer (.exe)' },
      { suffix: '.msi', label: 'Installer (.msi)' },
    ],
  },
  {
    id: 'mac',
    name: 'macOS',
    summary: 'Apple silicon.',
    files: [{ suffix: '.dmg', label: 'Disk image (.dmg)' }],
  },
  {
    id: 'linux',
    name: 'Linux',
    summary: 'Built on Ubuntu 22.04; the AppImage for other distributions.',
    files: [
      { suffix: '.deb', label: 'Ubuntu / Debian (.deb)' },
      { suffix: '.AppImage', label: 'AppImage' },
    ],
  },
]

export interface FirstLaunchNote {
  platform: string
  text: string
}

/** The installers are not code-signed yet, so the OS warns once (docs/RELEASING.md). */
export const FIRST_LAUNCH_NOTES: readonly FirstLaunchNote[] = [
  { platform: 'Windows', text: 'SmartScreen may say the app is unrecognised: choose More info, then Run anyway.' },
  {
    platform: 'macOS',
    text: 'The app is not notarised yet: right-click it in Applications and choose Open, or run `xattr -cr` on it once.',
  },
  {
    platform: 'Linux',
    text: 'Install the .deb with `sudo apt install ./<file>.deb`, or make the AppImage executable and run it.',
  },
]
