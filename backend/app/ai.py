"""Penulis cerita soal berbasis AI DeepSeek (fitur "Petualangan Cerita").

Prinsip:
- AI hanya MENARASIKAN soal. Bilangan, operasi, dan jawaban dibuat & dihitung oleh
  mesin matematika di frontend; backend tidak menghitung ulang.
- Tidak ada data identitas siswa yang dikirim ke DeepSeek: hanya tema + bilangan.
- Kunci API hanya ada di server (backend/.env), tidak pernah dikirim ke perangkat.
"""

from __future__ import annotations

import json
import re
import urllib.error
import urllib.request
from typing import Any

from .config import pengaturan

TEMA = {
    "suhu": "suhu udara atau suhu ruang pendingin (satuan °C)",
    "laut": "posisi robot selam/ikan terhadap permukaan laut (meter; negatif = di bawah permukaan laut)",
    "lift": "lantai gedung dengan lift (lantai 0 = lantai dasar, negatif = lantai bawah tanah)",
    "game": "skor poin dalam permainan video",
    "kuis": "skor lomba cerdas cermat antarkelas (benar menambah, salah mengurangi skor)",
    "warung": "untung (positif) dan rugi (negatif) warung kelas, dalam ribu rupiah",
    "pendaki": "posisi pendaki gunung terhadap pos istirahat (meter; negatif = di bawah pos)",
}

MAKNA_OPERASI = {
    "+": "nilai awal {a}, lalu berubah sebesar {b} (positif = naik/bertambah, negatif = turun/berkurang)",
    "−": "selisih: nilai pertama {a} dikurangi nilai kedua {b}",
    "×": "perubahan sebesar {b} terjadi sebanyak {a} kali",
    ":": "total perubahan {a} dibagi rata menjadi {b} bagian yang sama",
}

PROMPT_SISTEM = """Kamu adalah teman belajar matematika untuk siswa SMP di Indonesia.
Tugasmu: menulis SATU soal cerita singkat yang seru tentang operasi bilangan bulat.
Aturan wajib:
- Bahasa Indonesia yang ramah, sapaan "kamu", kalimat pendek (maks. 15 kata per kalimat).
- "cerita" maksimal 40 kata. Semua bilangan soal harus muncul di cerita.
- Tulis bilangan dengan angka. Untuk perubahan, pakai kata naik/turun/mendapat/kehilangan.
- JANGAN menulis jawaban atau petunjuk hasil di "cerita" maupun "pertanyaan".
- "pertanyaan" meminta tepat satu bilangan bulat yang nilainya sama dengan jawaban (maks. 15 kata).
- "tafsir" (maks. 25 kata) menjelaskan arti jawaban dalam konteks cerita dan memuat jawabannya.
- Konten aman untuk anak: tanpa kekerasan, merek, tokoh nyata, atau data pribadi.
Balas HANYA JSON: {"cerita": "...", "pertanyaan": "...", "tafsir": "..."}"""


class GalatAi(Exception):
    """AI tidak tersedia atau balasannya tidak memenuhi syarat."""


def ai_aktif() -> bool:
    return bool(pengaturan.deepseek_api_key)


def _jumlah_kata(teks: str) -> int:
    return len(teks.split())


def _fmt(v: int) -> str:
    return f"−{-v}" if v < 0 else str(v)


def _rapikan(teks: Any, maks_kata: int) -> str:
    if not isinstance(teks, str):
        raise GalatAi("Balasan AI tidak lengkap.")
    teks = re.sub(r"\s+", " ", teks).strip()
    if not teks or _jumlah_kata(teks) > maks_kata:
        raise GalatAi("Balasan AI terlalu panjang atau kosong.")
    return teks


def _panggil_deepseek(pesan: list[dict[str, str]]) -> str:
    """Memanggil API chat DeepSeek (kompatibel OpenAI) dan mengembalikan teks balasan."""
    badan = json.dumps(
        {
            "model": pengaturan.deepseek_model,
            "messages": pesan,
            "response_format": {"type": "json_object"},
            "temperature": 1.1,
            "max_tokens": 400,
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        f"{pengaturan.deepseek_url}/chat/completions",
        data=badan,
        headers={
            "Authorization": f"Bearer {pengaturan.deepseek_api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            isi = json.loads(res.read().decode("utf-8"))
        return isi["choices"][0]["message"]["content"]
    except (urllib.error.URLError, TimeoutError, KeyError, IndexError, ValueError) as e:
        raise GalatAi("Layanan AI tidak dapat dihubungi.") from e


def buat_cerita(tema: str, operasi: str, a: int, b: int, jawaban: int) -> dict[str, str]:
    """Meminta DeepSeek menulis soal cerita untuk `a operasi b` (jawaban dari mesin matematika frontend)."""
    if not ai_aktif():
        raise GalatAi("Fitur AI belum diaktifkan di server.")
    permintaan = (
        f"Tema: {TEMA[tema]}.\n"
        f"Model matematika: {_fmt(a)} {operasi} {_fmt(b)} = {_fmt(jawaban)}.\n"
        f"Makna operasi: {MAKNA_OPERASI[operasi].format(a=_fmt(a), b=_fmt(b))}.\n"
        f"Jawaban yang benar: {_fmt(jawaban)} (jangan ditulis di cerita/pertanyaan)."
    )
    teks = _panggil_deepseek([{"role": "system", "content": PROMPT_SISTEM}, {"role": "user", "content": permintaan}])
    try:
        data = json.loads(teks)
    except ValueError as e:
        raise GalatAi("Balasan AI bukan JSON.") from e
    if not isinstance(data, dict):
        raise GalatAi("Balasan AI tidak sesuai format.")
    return {
        "cerita": _rapikan(data.get("cerita"), 50),
        "pertanyaan": _rapikan(data.get("pertanyaan"), 20),
        "tafsir": _rapikan(data.get("tafsir"), 35),
    }
