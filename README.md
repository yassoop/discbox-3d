<div align="center">

<img src="build/icon.png" alt="DiscBox 3D Icon" width="96" height="96" />

# DiscBox 3D

**A tactile 3D physical media music player inspired by early-2000s 3D console shelves and vintage movie turntables.**  
*Browse glossy 3D cases, watch them swing open, and drop discs onto an Orbit Disc Deck or Classic Walnut Turntable.*

[![Latest Release](https://img.shields.io/github/v/release/yassoop/discbox-3d?style=for-the-badge&color=6ee016&labelColor=111827)](https://github.com/yassoop/discbox-3d/releases/latest)
[![Platforms](https://img.shields.io/badge/Platforms-Linux%20%7C%20Windows%20%7C%20macOS%20%7C%20Android%20%7C%20TV-22c55e?style=for-the-badge&labelColor=111827)](https://github.com/yassoop/discbox-3d/releases/latest)
[![License](https://img.shields.io/badge/License-MIT-38bdf8?style=for-the-badge&labelColor=111827)](#)

<br />

<img src="docs/screenshots/hero-3d-shelf.jpg" alt="DiscBox 3D — 3D Physical Disc Shelf and Orbit Disc Deck" width="100%" />

</div>

---

## Visual Previews

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/turntable-lofi-room.jpg" alt="Classic Movie Walnut Turntable & Rainy Lo-Fi Desk" width="100%" />
      <br />
      <strong>Classic Walnut Turntable &amp; Rainy Lo-Fi Desk</strong><br />
      <sub>Animated S-shaped chrome tonearm, 12&quot; grooved vinyl LP, warm desk lamp &amp; falling 3D rain</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/crt-lounge-jewel.jpg" alt="Open Clear CD Jewel Case & Cyber Prism Deck" width="100%" />
      <br />
      <strong>Tactile Case-to-Player Choreography</strong><br />
      <sub>Clear CD Jewel cases swing open as the disc lifts smoothly onto the Orbit Disc Deck</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/lyrics-3d-board.jpg" alt="On-Demand 3D Synced Lyrics Board" width="100%" />
      <br />
      <strong>On-Demand 3D Karaoke Lyrics Board (<code>L</code>)</strong><br />
      <sub>Smooth 3D camera glide to auto-fetched time-synced LRCLIB lyrics with click-to-seek</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/discbox-wrapped.jpg" alt="DiscBox Wrapped Interactive Story & Shareable Poster" width="100%" />
      <br />
      <strong>DiscBox Wrapped &amp; 9:16 Poster Export</strong><br />
      <sub>Interactive 6-slide listening recap with 1-click 1080×1920 vertical PNG story export</sub>
    </td>
  </tr>
</table>

---

## Download (All Platforms & All Linux Distros)

Grab the latest installers from **[GitHub Releases](https://github.com/yassoop/discbox-3d/releases/latest)**:

| Platform / Distro | Package | Install / Run |
|---|---|---|
| **Any Linux Distro / SteamOS** | `.AppImage` | `chmod +x DiscBox-3D-*.AppImage && ./DiscBox-3D-*.AppImage` |
| **Ubuntu, Debian, Linux Mint, Pop!_OS, Zorin** | `.deb` | `sudo apt install ./DiscBox-3D-*-Debian-Ubuntu-*.deb` |
| **Fedora, RHEL, openSUSE, Nobara, Rocky** | `.rpm` | `sudo dnf install ./DiscBox-3D-*-Fedora-openSUSE-*.rpm` |
| **Arch Linux, Manjaro, EndeavourOS, CachyOS** | `.pacman` | `sudo pacman -U ./DiscBox-3D-*-Arch-x64.pacman` |
| **Portable Any Linux (NixOS, Void, Gentoo, etc.)** | `.tar.gz` | Extract, run `./discbox-3d` (or `./install-desktop.sh` for app menu) |
| **Windows 10 / 11 (x64)** | Setup `.exe` / Portable `.exe` | Double-click installer or portable `.exe` |
| **macOS (Apple Silicon & Intel)** | `.dmg` / `.zip` | Open `.dmg` and drag to Applications |
| **Android Phone** | `DiscBox-3D-Phone.apk` | Sideload APK (HD 3D graphics + Performance/HD/Ultra selector, local audio) |
| **Android TV Box / Google TV** | `DiscBox-3D-AndroidTV.apk` | Sideload APK (HD 3D 10-foot D-Pad remote UI + Wi-Fi TV streaming) |

---

## Features
- **Album-Art Adaptive Lighting:** Automatically samples dominant vibrant colors from the playing album cover to tint 3D studio lights, horizon arc, spectrum ring, lyrics wall halo, and HUD accents (toggleable in Settings).
- **360° Flip & Inspect 3D Case Mode (`I`):** Pull any 3D case close to center camera and drag freely to spin 360°—revealing a procedural **Collector's Back Cover** (track specs, duration, album, spin count, serial `#001/N`, and barcode).
- **Upgraded Android HD 3D Graphics & Quality Selector:** Android Phone & Android TV now ship with crisp antialiased HD 3D rendering, baked studio softbox reflections, glossy specular studio floors, 512px mipmapped covers, and all 7 animated 3D Room Environments—plus a **3D Graphics Quality** switch (`Auto / Performance / HD 3D / Ultra 3D`) in Settings.
- **Tactile Physics & Living Studio Polish:** Cursor-driven holographic 3D hover tilt on the focused case, click-and-drag scrubbing directly on the spinning 3D disc platter, subtle idle camera breathing, and floating sunlit studio dust motes.
- **Cozy Ambient Soundscape Mixer:** Pure Web Audio synthesized **Rain on Window** and **Warm Vinyl Crackle** with independent volume sliders (0 external audio files).
- **5-Band Real Web Audio Equalizer, Queue Drawer (`Q`), Custom Record Crates & Sleep Timer:** 5-band parametric EQ (`60Hz–12kHz`) with 6 presets, slide-out **Up Next** queue drawer with reordering, custom **3D Record Crates (Playlists)** filter pills in the top bar, and a `15m / 30m / 60m` Sleep Timer with a gentle 15-second fade-out.
- **7 Physical 3D Case Styles:** **2006 Lime Case**, **Classic Clear CD Jewel**, **12" Vinyl LP Sleeve**, **Collector's SteelBook**, **Cyber MiniDisc (MD)**, **90s Cassette Norelco Box**, and **Deluxe Cardboard Digipak** — with proactive texture preloading for zero blank-cover flashes on fast scrolling.
- **6 Selectable 3D Player Hardware Decks:** **Orbit Disc Deck** (48-bar 3D spectrum ring), **Classic Walnut Turntable** (animated chrome tonearm & diamond needle), **Vacuum Tube CD Deck** (glowing glass tubes & dancing analog VU meters), **80s Hi-Fi Boombox** (bass-pulsing speaker woofers & 12-bar LED EQ), **Linear-Tracking Turntable** (brushed silver & teak tangential laser rail), and **Y2K Transparent Discman**.
- **7 Animated 3D Room Scenes & 8 Color Atmospheres:** **Studio Stage**, **Rainy Lo-Fi Desk**, **2006 CRT Lounge**, **Tokyo Neon Rooftop**, **Vinyl Record Shop** (swaying Edison bulbs & ON AIR neon), **Synthwave Horizon** (striped retro sun, neon grid & floating prisms), and **Zen Shoji Room** (glowing lantern & drifting 3D sakura petals) in both Light & Dark modes.
- **Curved Collector's Wall Arc:** Focusing on Player View smoothly arranges your 3D cases into a curved collector's gallery behind the player, gliding right back when returning to the shelf.
- **On-Demand Resizable 3D Wall Lyrics Board (`L`):** Smooth camera glide to an angled wall-mounted 3D screen with auto-fetched time-synced LRCLIB lyrics, click-to-seek, and live `75%–145%` (`S / M / L / XL`) resizing.
- **Game-Style Fullscreen Mode (`F` / `F11`):** Full-bleed console-style immersive view.
- **DiscBox Wrapped:** Interactive 6-slide story recap of your spins, minutes, Top 5 discs, Top Artist, and Listening Persona—complete with **1-click 1080×1920 vertical PNG poster export** for TikTok / Instagram Stories / X.
- **Always-on-Top Mini Desk Widget:** Press `M` (or click the **Mini** icon) to shrink the player into a compact `340×340` floating spinning turntable/disc desk widget.
- **"Now Spinning" Floating Badge Toast & UI Sound Effects:** Tactile rising chime and floating pill toast whenever a disc seats on the spindle.
- **Zero-Friction Built-in Demo Discs:** Try the 3D shelf, disc choreography, turntable, and synced lyrics immediately—even with an empty music folder—via 5 built-in royalty-free Web Audio demo discs with custom artwork.
- **Spotify / System Companion Mode (Linux):** Toggle **Spotify** in the top bar to watch 3D cases open and spin live for whatever song is playing in Spotify, YouTube Music, or any MPRIS media player.
- **Auto-Import & HD Cover Caching:** Automatically scans your local music folders, extracts embedded art, fetches missing `640×640` HD covers (Spotify oEmbed → iTunes → Deezer), and caches everything locally.

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `←` / `→` or Mouse Wheel | Flip through 3D disc cases |
| `PageUp` / `PageDown` · `Home` / `End` | Fast-jump ±10 cases or first/last case on the 3D shelf |
| `Enter` or Click Focused Case | Open 3D case & drop disc onto player |
| `Space` | Play / Pause |
| `Shift+←` / `Shift+→` or `,` / `.` | Jump back / forward 10 seconds |
| `0`–`9` | Jump to 0%–90% of the current track |
| `I` | Open / Close 360° Flip & Inspect 3D Case Mode (with Collector's Back Cover) |
| `Q` | Toggle Up Next Queue Drawer |
| `L` | Glide camera to / from the resizable 3D Wall Lyrics Board |
| `F` or `F11` | Toggle Game-Style Fullscreen Mode |
| `M` | Toggle Always-on-Top Mini Desk Widget |
| `Tab` | Switch between 3D Shelf View & Close-Up Player View |
| `H` | Hide / Show bottom control bar |
| `/` | Focus instant search bar |

## Run From Source
```bash
git clone https://github.com/yassoop/discbox-3d.git
cd discbox-3d
npm install
npm start
```

## Build Releases Locally
- **Universal Portable Linux `.tar.gz`:** `npm run build:linux-portable`
- **Portable Windows x64 `.exe` & `.zip`:** `npm run build:win-usb`
- **Android Phone & Android TV `.apk`s:** `bash scripts/build-android-apks.sh`
- **Automated All-Distro CI Releases:** Push a tag (`v*`) or trigger `.github/workflows/release.yml` on GitHub Actions.
