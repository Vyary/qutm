<div align="center">

# Qutm

**Quest Tracker Improved - a Path of Exile 2 overlay**

[Download](https://github.com/Vyary/qutm/releases/latest) · [Website](https://qutm.app) · [Changelog](https://qutm.app/changelog) · [Discord](https://discord.com/invite/TfpK2fnCmF) · [Patreon](https://patreon.com/qutm) · [Issues](https://github.com/Vyary/qutm/issues)

</div>

---

A lightweight, transparent overlay that guides you through the campaign without missing quests, items, or rewards.

Qutm is built to be **simple and lightweight**, with **Linux & Windows as a main focus** (macOS builds are published too). It sticks to the essentials: a campaign zone guide, layout maps, and quick price checks. No account and no telemetry.

> This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

## Features

- **Zone guide** - step-by-step progression, updated automatically as you change zones, with a built-in guide editor and import/export
- **Layout widget** - points of interest for the current zone, with a built-in layout editor and import/export
- **Price check** - hover an item and get its price, with filters and a link to open the trade search
- **Inventory scan (Beta)** - add items to a virtual inventory and see the top 10 most expensive items
- **Guided tours** - built-in walkthroughs for each widget
- **Auto-updates** and minimal performance impact

## Default shortcuts

| Action | Shortcut |
|---|---|
| Interact / passthrough toggle | `Ctrl` + `Shift` + `F` |
| Price check item | `Alt` + `D` |
| Scan inventory (Beta) | `F5` |
| Return to game | `Esc` |

All shortcuts can be changed in Settings.

## Install

Download the latest version from the [Releases page](https://github.com/Vyary/qutm/releases/latest), run it, and follow the quick setup.

| Platform | Package |
|---|---|
| Linux | `.AppImage`, `.deb`, `.rpm`, Arch `.pkg.tar.zst` |
| Windows | `.exe` or `.msi` |
| macOS | `.dmg` (Apple Silicon and Intel) |

Linux is the main focus. Windows and macOS builds are also available, and compatibility reports are welcome.

## Setup

1. Select your `Client.txt` (in the game's `logs` folder)
2. Set the overlay shortcut
3. Choose your widgets and league (optionally take the guided tour)

Qutm reads `Client.txt` to show or hide the overlay and track your current zone. When you press the price-check or inventory-scan shortcut, it sends a single `Ctrl+C` to the focused window and reads the clipboard once for the hovered item. The only other synthetic input is `Alt+Tab`, used when you click the overlay to return to the game.

Qutm does not read game memory, inject code, capture the screen, or collect telemetry.

## Other tools

If you need something with a broader feature set, these community tools are worth a look:

- [Exile-UI](https://github.com/Lailloken/Exile-UI) - AutoHotkey-based overlay for Path of Exile 1 and 2 with item info, price checking, campaign tracking, and other utilities.
- [ExileCompass](https://github.com/juddisjudd/exilecompass) - Overlay for Path of Exile 1 and 2 with campaign progress tracking, reward checklists, build and gem management, stash search, and run timers.
- [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2) - Path of Exile 2 price-checking overlay with trade search helpers, forked from Awakened PoE Trade.
- [poe2k](https://poe2k.com/) - Path of Exile 2 tool database, with an overlay for price checks and trade lookups.
- [Sidekick](https://github.com/Sidekick-Poe/Sidekick) - Companion app for Path of Exile 1 and 2 with price checking and map modifier warnings.

## Development

**Requirements:** [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform

```bash
git clone https://github.com/Vyary/qutm.git
cd qutm
npm install
npm run tauri dev
```

Build a release binary:

```bash
npm run tauri build
```

## Contributing

Bug reports, layout suggestions, and pull requests are welcome via [Issues](https://github.com/Vyary/qutm/issues) or the [Discord](https://discord.com/invite/TfpK2fnCmF).

## License

Apache License 2.0 - see [LICENSE](https://github.com/Vyary/qutm/blob/main/LICENSE).
