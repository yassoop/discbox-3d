# DiscBox 3D

A nostalgic, tactile **3D Physical Media Music Player** inspired by early-2000s 3D console media shelves and vintage movie turntables—built for **all Linux distros, Windows, macOS, Android Phone, and Android TV Box**.

## Download (All Platforms & All Linux Distros)

Grab the latest release from **[GitHub Releases](https://github.com/yassoop/discbox-3d/releases/latest)**:

| Platform / Distro | Package | Install / Run |
|---|---|---|
| **Any Linux Distro / SteamOS** | `.AppImage` | `chmod +x DiscBox-3D-*.AppImage && ./DiscBox-3D-*.AppImage` |
| **Ubuntu, Debian, Linux Mint, Pop!_OS, Zorin** | `.deb` | `sudo apt install ./DiscBox-3D-*-Debian-Ubuntu-*.deb` |
| **Fedora, RHEL, openSUSE, Nobara, Rocky** | `.rpm` | `sudo dnf install ./DiscBox-3D-*-Fedora-openSUSE-*.rpm` |
| **Arch Linux, Manjaro, EndeavourOS, CachyOS** | `.pacman` | `sudo pacman -U ./DiscBox-3D-*-Arch-x64.pacman` |
| **Portable Any Linux (NixOS, Void, Gentoo, etc.)** | `.tar.gz` | Extract, run `./discbox-3d` (or `./install-desktop.sh` for app menu) |
| **Windows 10 / 11 (x64)** | Setup `.exe` / Portable `.exe` | Double-click installer or portable `.exe` |
| **macOS (Apple Silicon & Intel)** | `.dmg` / `.zip` | Open `.dmg` and drag to Applications |
| **Android Phone** | `DiscBox-3D-Phone.apk` | Sideload APK (touch-optimized, scans local device audio) |
| **Android TV Box / Google TV** | `DiscBox-3D-AndroidTV.apk` | Sideload APK (10-foot D-Pad remote UI + Wi-Fi TV streaming) |

## Features
- **3D Physical Media Shelf:** Browse your music as glossy 3D **2006 Lime Cases**, **Classic Clear CD Jewel cases**, or **12" Vinyl LP sleeves** with printed spines and favorite star badges.
- **Tactile Case-to-Player Choreography:** Click any 3D case → it glides forward, swings open on its hinge, the disc lifts out and flies cleanly onto the center spindle of either the **Orbit Disc Deck** (with 48-bar 3D audio spectrum ring) or the **Classic Movie Walnut Turntable** (with animated S-shaped chrome tonearm & diamond needle).
- **On-Demand 3D Lyrics Board:** Click **Lyrics** (or press `L`) to glide the 3D camera smoothly across the studio to a glowing 3D karaoke lyrics board with auto-fetched time-synced LRCLIB lyrics and click-to-seek.
- **DiscBox Wrapped:** Interactive 6-slide story recap of your spins, minutes, Top 5 discs, Top Artist, and Listening Persona—complete with **1-click 1080×1920 vertical PNG poster export** for TikTok / Instagram Stories / X.
- **"Now Spinning" Floating Badge Toast & UI Sound Effects:** Tactile rising chime and floating pill toast whenever a disc seats on the spindle.
- **Cozy 3D Room Scenes:** Switch between **Studio Stage**, **Rainy Lo-Fi Desk** (animated falling 3D rain, warm brass desk lamp & walnut tabletop), and **2006 CRT Lounge** (silver CRT TV & retro white console tower).
- **Always-on-Top Mini Desk Widget:** Press `M` (or click **Mini**) to shrink the player into a compact `340×340` floating spinning turntable/disc desk widget.
- **Zero-Friction Built-in Demo Discs:** Try the 3D shelf, disc choreography, turntable, and synced lyrics immediately—even with an empty music folder—via built-in royalty-free Web Audio demo discs.
- **Spotify / System Companion Mode (Linux):** Toggle **Spotify** in the top bar to watch 3D cases open and spin live for whatever song is playing in Spotify, YouTube Music, or any MPRIS media player.
- **Auto-Import & HD Cover Caching:** Automatically scans your local music folders, extracts embedded art, fetches missing `640×640` HD covers (Spotify oEmbed → iTunes → Deezer), and caches everything locally.

## Run From Source
```bash
npm install
npm start
```

## Build Releases Locally
- **Universal Portable Linux `.tar.gz`:** `npm run build:linux-portable`
- **Portable Windows x64 `.exe` & `.zip`:** `npm run build:win-usb`
- **Android Phone & Android TV `.apk`s:** `bash scripts/build-android-apks.sh`
- **Automated All-Distro CI Releases:** Push a tag (`v*`) or trigger `.github/workflows/release.yml` on GitHub Actions.
