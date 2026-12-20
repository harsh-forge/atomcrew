---
title: Install
description: Download and install AtomCrew on Windows, macOS or Linux.
---

Installers for the current version and the one before it are on the
[download page](../../../#download) and on [GitHub Releases](https://github.com/harsh-forge/atomcrew/releases).

| System | File | Notes |
|---|---|---|
| Windows | `AtomCrew_<version>_x64-setup.exe` | 64-bit installer, installs for the current user |
| macOS | `AtomCrew_<version>_aarch64.dmg` | Apple silicon |
| Linux | `AtomCrew_<version>_amd64.deb` or `.AppImage` | Built on Ubuntu 22.04 |

## Windows

1. Download the `setup.exe` and run it.
2. The installers are not code-signed yet, so **SmartScreen** may say the app is unrecognised. Choose
   **More info**, then **Run anyway**.
3. Start AtomCrew from the Start menu. The [first run](../first-run/) wizard opens.

## macOS

1. Open the `.dmg` and drag AtomCrew into **Applications**.
2. The app is not notarised yet, so **Gatekeeper** blocks a normal double-click the first time. Right-click AtomCrew
   in Applications and choose **Open**, or run this once in Terminal:

   ```sh
   xattr -cr /Applications/AtomCrew.app
   ```

## Linux

Install the `.deb` on Ubuntu or Debian:

```sh
sudo apt install ./AtomCrew_*_amd64.deb
```

Or make the AppImage executable and run it:

```sh
chmod +x AtomCrew_*_amd64.AppImage
./AtomCrew_*_amd64.AppImage
```

The app keeps keys in the Secret Service (for example GNOME Keyring), so a desktop session with a keyring is needed.

## Updates

Once installed, the app checks for a new version by itself and installs only updates whose signature matches. See
[Updates and uninstall](../../updates-and-uninstall/).
