---
title: Updates and uninstall
description: How the app updates itself, and how to remove it with or without your data.
---

## Updates

The app checks GitHub for a new version a minute after it starts, then every 6 hours. When one is available it tells
you; **Settings → Updates** shows your version and has **Check for updates** and **Install and restart**.

An update is installed only if its signature matches the key built into the app and its signed version is the one
announced, so a tampered or older installer is refused. Downloads use HTTPS only. Installing stops the app's local
service first and restarts the app afterwards.

Only the current version and the one before it are kept on the [download page](../../#download).

## Uninstall

**Windows:** uninstall AtomCrew from **Settings → Apps** (or Control Panel). The uninstaller asks whether to
**Delete the application data**:

- Unticked (the default): the program is removed, your data folder and keychain entries stay, so a reinstall picks up
  where you left off.
- Ticked: it also deletes all the app's data, as `wipe` below does.

**macOS:** quit the app and move it from Applications to the Bin. **Linux:** remove the `.deb` package with your package
manager, or delete the AppImage. On both, run `wipe` first if you want your data gone too.

## Delete all data: `wipe`

The bundled command-line tool deletes everything the app stored: the data folder (`~/.atomcrew`), the window's browser
data and every keychain entry the app wrote, plus the code sandbox profile on Windows. It shows the plan first, asks
you to type the word `wipe`, and refuses while the app is running.

On Windows the tool is `atomcrewd.exe` in the `atomcrewd` folder next to the installed app:

```sh
atomcrewd wipe --dry-run   # only show what would be deleted
atomcrewd wipe             # delete, after you confirm
```

From a source checkout the same command is `atomcrew wipe`.
