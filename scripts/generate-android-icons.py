import os
import struct
import zlib
import math

def write_png(path, width, height, rgba_bytes):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(rgba_bytes[y * stride : (y + 1) * stride])

    def chunk(tag, data):
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)

def clamp(v, lo=0, hi=255):
    return max(lo, min(hi, int(v)))

def draw_orb_icon(size):
    buf = bytearray(size * size * 4)
    cx = cy = size / 2.0
    r_outer = size * 0.44
    r_orb = size * 0.36
    r_hole = size * 0.11
    for y in range(size):
        for x in range(size):
            dx = x - cx
            dy = y - cy
            dist = math.hypot(dx, dy)
            idx = (y * size + x) * 4

            # Rounded silver-white tile background
            ax, ay = abs(dx), abs(dy)
            corner_r = size * 0.22
            box_half = size * 0.46 - corner_r
            cdx = max(0.0, ax - box_half)
            cdy = max(0.0, ay - box_half)
            in_tile = math.hypot(cdx, cdy) <= corner_r

            if not in_tile:
                buf[idx:idx+4] = bytes([0, 0, 0, 0])
                continue

            # Glossy silver-white card base
            grad = 1.0 - (y / size) * 0.22
            r, g, b = 236 * grad, 244 * grad, 250 * grad

            if dist <= r_orb:
                # Glowing Xbox 360 lime-green optical disc orb
                gx = (dx + r_orb * 0.35) / (r_orb * 1.4)
                gy = (dy + r_orb * 0.35) / (r_orb * 1.4)
                hl = max(0.0, 1.0 - math.hypot(gx, gy))
                r = 46 + hl * 168
                g = 152 + hl * 98
                b = 14 + hl * 90

                # Glossy concentric optical disc ring + soft prism highlight (original DiscBox 3D mark)
                if abs(dist - r_orb * 0.68) < size * 0.022:
                    r = min(255, r + 95)
                    g = min(255, g + 95)
                    b = min(255, b + 95)
                elif abs(dx + dy * 0.65) < size * 0.06 and dist > r_hole * 1.45 and dist < r_orb * 0.92:
                    r = min(255, r + 42)
                    g = min(255, g + 48)
                    b = min(255, b + 36)

                if dist <= r_hole * 1.45:
                    r, g, b = 232, 240, 247
                if dist <= r_hole * 0.65:
                    r, g, b = 34, 48, 58
            elif dist <= r_outer:
                # Subtle white rim
                r, g, b = 248, 252, 255

            buf[idx] = clamp(r)
            buf[idx + 1] = clamp(g)
            buf[idx + 2] = clamp(b)
            buf[idx + 3] = 255
    return buf

def draw_tv_banner(w=320, h=180):
    buf = bytearray(w * h * 4)
    orb_cx, orb_cy = 96.0, h / 2.0
    r_orb = 54.0
    r_hole = 16.0
    for y in range(h):
        for x in range(w):
            idx = (y * w + x) * 4
            # Sleek Xbox 360 NXE silver-to-dark-emerald TV banner gradient
            t = x / float(w)
            ty = y / float(h)
            r = 20 + (1 - t) * 28 + (1 - ty) * 18
            g = 34 + t * 55 + (1 - ty) * 24
            b = 30 + (1 - t) * 32

            # Glowing lime accent stripe near bottom
            if 154 <= y <= 162:
                r, g, b = 128, 236, 36

            # Glowing 3D Xbox disc orb on left side
            dx = x - orb_cx
            dy = y - orb_cy
            dist = math.hypot(dx, dy)
            if dist <= r_orb:
                hl = max(0.0, 1.0 - math.hypot((dx + 18) / 72.0, (dy + 18) / 72.0))
                r = 46 + hl * 175
                g = 152 + hl * 98
                b = 14 + hl * 95
                if abs(dist - r_orb * 0.68) < 2.8:
                    r, g, b = min(255, r + 95), min(255, g + 95), min(255, b + 95)
                elif abs(dx + dy * 0.65) < 9 and dist > r_hole * 1.45 and dist < r_orb * 0.92:
                    r, g, b = min(255, r + 42), min(255, g + 48), min(255, b + 36)
                if dist <= r_hole * 1.4:
                    r, g, b = 232, 240, 248
                if dist <= r_hole * 0.65:
                    r, g, b = 28, 38, 46
            elif dist <= r_orb + 14:
                glow = max(0.0, 1.0 - (dist - r_orb) / 14.0) * 0.45
                r = min(255, r + 110 * glow)
                g = min(255, g + 235 * glow)
                b = min(255, b + 35 * glow)

            # Stylized glossy horizontal bars representing "X360 TV" shelf motif on right
            if 178 <= x <= 292:
                if 54 <= y <= 72 or 84 <= y <= 98 or 110 <= y <= 122:
                    if y <= 72:
                        r, g, b = 242, 249, 255
                    elif y <= 98:
                        r, g, b = 146, 242, 54
                    else:
                        r, g, b = 186, 206, 222

            buf[idx] = clamp(r)
            buf[idx + 1] = clamp(g)
            buf[idx + 2] = clamp(b)
            buf[idx + 3] = 255
    return buf

if __name__ == "__main__":
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    base = os.path.join(root, "android-native", "res")
    write_png(f"{base}/mipmap-xxhdpi/ic_launcher.png", 144, 144, draw_orb_icon(144))
    write_png(f"{base}/mipmap-xhdpi/ic_launcher.png", 96, 96, draw_orb_icon(96))
    write_png(f"{base}/drawable-xhdpi/tv_banner.png", 320, 180, draw_tv_banner(320, 180))
    write_png(os.path.join(root, "build", "icon.png"), 512, 512, draw_orb_icon(512))
    print("Generated Desktop (512px) & Android Phone/TV icons/banner PNGs.")
