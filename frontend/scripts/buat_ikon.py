"""Membuat ikon PNG aplikasi Bilabul tanpa pustaka tambahan.

Logo: huruf "b" putih (Bilabul) yang perutnya berupa cincin bulat ("bulat"),
di atas gradasi ungu → merah muda. Bentuknya sama dengan public/favicon.svg.

Jalankan dari folder frontend:  python scripts/buat_ikon.py
"""

import math
import struct
import zlib
from pathlib import Path

UNGU = (0x6D, 0x28, 0xD9)
MERAH_MUDA = (0xBE, 0x18, 0x5D)
PUTIH = (0xFF, 0xFF, 0xFF)
SAMPEL = 4  # supersampling per sumbu agar tepi halus


def png(lebar: int, piksel: list[list[tuple[int, int, int]]]) -> bytes:
    def potongan(jenis: bytes, data: bytes) -> bytes:
        isi = jenis + data
        return struct.pack(">I", len(data)) + isi + struct.pack(">I", zlib.crc32(isi) & 0xFFFFFFFF)

    mentah = b"".join(b"\x00" + bytes(c for p in baris for c in p) for baris in piksel)
    ihdr = struct.pack(">IIBBBBB", lebar, lebar, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + potongan(b"IHDR", ihdr) + potongan(b"IDAT", zlib.compress(mentah, 9)) + potongan(b"IEND", b"")


def di_huruf(x: float, y: float) -> bool:
    """Koordinat dalam satuan 0–64 (sama dengan viewBox favicon.svg)."""
    # Batang "b": persegi panjang 15.5–23.5 × 10–52 dengan sudut membulat r=4.
    cx = min(max(x, 15.5 + 4), 23.5 - 4)
    cy = min(max(y, 10 + 4), 52 - 4)
    if (x - cx) ** 2 + (y - cy) ** 2 <= 16:
        return True
    # Perut "b": cincin pusat (33.5, 37), jari-jari 8–15.
    r = math.hypot(x - 33.5, y - 37)
    return 8 <= r <= 15


def campur(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[float, float, float]:
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def gambar(ukuran: int, skala_isi: float) -> bytes:
    """skala_isi < 1 memberi ruang aman untuk ikon maskable."""
    o = ukuran * (1 - skala_isi) / 2
    s = ukuran / 64 * skala_isi
    piksel = []
    for py in range(ukuran):
        baris = []
        for px in range(ukuran):
            total = [0.0, 0.0, 0.0]
            for sy in range(SAMPEL):
                for sx in range(SAMPEL):
                    X = px + (sx + 0.5) / SAMPEL
                    Y = py + (sy + 0.5) / SAMPEL
                    if di_huruf((X - o) / s, (Y - o) / s):
                        w = PUTIH
                    else:
                        w = campur(UNGU, MERAH_MUDA, (X + Y) / (2 * ukuran))
                    for i in range(3):
                        total[i] += w[i]
            baris.append(tuple(round(c / SAMPEL**2) for c in total))
        piksel.append(baris)
    return png(ukuran, piksel)


def main() -> None:
    folder = Path(__file__).resolve().parent.parent / "public" / "icons"
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "icon-192.png").write_bytes(gambar(192, 1.0))
    (folder / "icon-512.png").write_bytes(gambar(512, 1.0))
    (folder / "icon-maskable-512.png").write_bytes(gambar(512, 0.7))
    (folder / "apple-touch-icon.png").write_bytes(gambar(180, 0.85))
    print("Ikon dibuat di", folder)


if __name__ == "__main__":
    main()
