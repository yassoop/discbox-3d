# X360 Disc Player — Android TV Box Guide

## Option 1: Instant Wi-Fi TV Box Mode (No APK Build Needed!)
1. Open **X360 Disc Player** on your Linux or Windows PC.
2. Click **TV Box** in the top bar and click **Start TV Server**.
3. On your Android TV Box, open any TV browser (TV Bro, Chrome, or Puffin TV) and enter the displayed link (e.g. `http://192.168.x.x:3600/?tv=1`).
4. Control all 125 songs, 3D cases, turntable, and 3D Lyrics Board straight from your TV remote:
   - `◀ / ▶`: Flip 3D cases (or step across transport controls)
   - `OK / Enter`: Open case & drop disc onto player/turntable
   - `▼ / ▲`: Switch focus between 3D cases and bottom controls
   - `Back`: Close Lyrics Board / menus
   - Hardware Play / Pause / Next / Prev keys work automatically!

## Option 2: Compile Standalone Android TV `.apk` (via GitHub Actions or Android SDK)
- Push this repo to GitHub and run the **Build Windows & Android TV** workflow (`.github/workflows/release.yml`) under the **Actions** tab to download the signed-debug `X360-Disc-Player-AndroidTV.apk` artifact.
- Install on your Android TV Box via USB stick or `adb install X360-Disc-Player-AndroidTV.apk`.
- On first launch on your Android TV Box, click **Connect to PC Server** and enter your PC's Wi-Fi URL (`http://192.168.x.x:3600`) to stream your full library, HD covers, and synced lyrics natively!
