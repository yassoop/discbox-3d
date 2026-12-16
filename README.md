# X360 Disc Player

A nostalgic, tactile **3D Music Player** inspired by the classic **Xbox 360 NXE Dashboard** and vintage movie turntables—built for **Linux, Windows, Android Phone, and Android TV Box**.

## Features
- **3D Physical Media Shelf:** Browse your music as glossy 3D **Xbox 360 lime-green cases**, **Classic Clear CD Jewel cases**, or **12" Vinyl LP sleeves** with printed spines and favorite achievement badges.
- **Tactile Case-to-Player Choreography:** Click any 3D case → it glides forward, swings open on its hinge, the disc lifts out and flies cleanly onto the center spindle of either the **Xbox 360 Disc Deck** (with 48-bar 3D audio spectrum ring) or the **Classic Movie Walnut Turntable** (with animated S-shaped chrome tonearm & diamond needle).
- **On-Demand 3D Lyrics Board:** Click **Lyrics** (or press `L`) to glide the 3D camera smoothly across the studio to a glowing 3D karaoke lyrics board with auto-fetched time-synced LRCLIB lyrics and click-to-seek.
- **X360 Disc Wrapped:** Interactive 6-slide Spotify-Wrapped-style story recap of your spins, minutes, Top 5 discs, Top Artist, and Xbox Achievement Listening Persona—complete with **1-click 1080×1920 vertical PNG poster export** for TikTok / Instagram Stories / X.
- **Xbox 360 "Now Spinning" Achievement Toast & NXE Sound Effects:** Nostalgic rising chime and curved green-orb toast whenever a disc seats on the spindle.
- **Cozy 3D Room Scenes:** Switch between **NXE Studio**, **Rainy Lo-Fi Desk** (animated falling 3D rain, warm brass desk lamp & walnut tabletop), and **2006 CRT Lounge** (silver CRT TV & vertical white Xbox 360 tower).
- **Always-on-Top Mini Desk Widget:** Press `M` (or click **Mini**) to shrink the player into a compact `340×340` floating spinning turntable/disc desk widget.
- **Zero-Friction Built-in Demo Discs:** Try the 3D shelf, disc choreography, turntable, and synced lyrics immediately—even with an empty music folder—via built-in royalty-free Web Audio demo discs.
- **Spotify / System Companion Mode (Linux):** Toggle **Spotify** in the top bar to watch 3D cases open and spin live for whatever song is playing in Spotify, YouTube Music, or any MPRIS media player.
- **Auto-Import & HD Cover Caching:** Automatically scans your local music folders, extracts embedded art, fetches missing `640×640` HD covers (Spotify oEmbed → iTunes → Deezer), and caches everything locally.
- **Multi-Platform:** Linux desktop, portable Windows x64 `.exe`, touch-optimized Android Phone `.apk`, and 10-foot D-Pad remote Android TV Box `.apk` + built-in Wi-Fi TV Server.

## Run Locally
```bash
npm install
npm start
```

## Build Releases
- **Portable Windows x64 `.exe` & `.zip`:** `npm run build:win-usb`
- **Android Phone & Android TV `.apk`s:** `bash scripts/build-android-apks.sh`
- **Automated CI Builds:** Push a tag (`v*`) or run `.github/workflows/release.yml` on GitHub Actions.
