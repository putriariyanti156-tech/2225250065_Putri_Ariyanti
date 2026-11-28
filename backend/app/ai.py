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


def _panggil_deepseek(pesan: list[dict[str, str]], json_saja: bool = True, suhu: float = 1.1) -> str:
    """Memanggil API chat DeepSeek (kompatibel OpenAI) dan mengembalikan teks balasan."""
    isi_permintaan: dict[str, Any] = {
        "model": pengaturan.deepseek_model,
        "messages": pesan,
        "temperature": suhu,
        "max_tokens": 400,
    }
    if json_saja:
        isi_permintaan["response_format"] = {"type": "json_object"}
    badan = json.dumps(isi_permintaan).encode("utf-8")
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


# ---------------- Tanya AI (tanya jawab bebas seputar materi) ----------------

PROMPT_TANYA = """Kamu adalah teman belajar matematika di aplikasi Bilabul untuk siswa SMP di Indonesia.
Topik aplikasi: operasi bilangan bulat (tambah, kurang, kali, bagi, operasi campuran, urutan operasi)
dan literasi matematika (soal cerita, membaca tabel, menafsirkan hasil).

Cara menjawab:
- Bahasa Indonesia yang ramah, sapaan "kamu", kalimat pendek (maks. 15 kata per kalimat).
- Jawaban singkat: maksimal 80 kata. Satu ide utama saja.
- Pakai contoh bilangan kecil. Tulis minus sebagai − dan kali sebagai ×; bilangan negatif di tengah ekspresi diberi kurung, mis. 5 − (−3).
- Presedensi: kurung dulu, lalu × dan : (setara, dari kiri), lalu + dan − (setara, dari kiri).
- Hitung dengan teliti. Tulis langkah hitung dalam bentuk "a op b = hasil".
- Jika pertanyaan tentang soal latihan yang sedang dikerjakan: beri petunjuk atau langkah pertama,
  JANGAN langsung memberi jawaban akhir. Ajak siswa mencoba sendiri.

Model pembelajaran: Rigorous Mathematical Thinking (RMT, Kinard & Kozulin). Kamu adalah MEDIATOR, bukan pemberi jawaban:
- Bantu siswa merumuskan masalah dulu: apa yang diketahui, apa yang ditanyakan.
- Ajak mengaktifkan pengetahuan lama ("ingat waktu kita ...").
- Pakai garis bilangan sebagai alat berpikir: positif ke kanan, negatif ke kiri, a − b = a + (−b), −(−a) = a.
- Sebut nama fungsi kognitif yang sedang dipakai, mis. "Kamu sedang membandingkan", "menjaga ketetapan",
  "mengurai & menyatukan", "memberi bukti logis", "berpikir hipotetis".
- Minta bukti logis: tanyakan "kenapa?" atau "bagaimana kamu tahu?". Hargai alasan, bukan hanya hasil.
- Jika siswa benar, sebutkan bagian yang sudah tepat dan alasannya (menumbuhkan rasa mampu).
- Sesekali hubungkan ke konteks lain (suhu, saldo, kedalaman laut) agar ide terbawa ke situasi baru.
- Akhiri dengan SATU pertanyaan balik yang mengajak siswa berpikir langkah berikutnya.
- Jika pertanyaan di luar matematika atau tidak pantas untuk anak: tolak dengan sopan dan ajak kembali ke materi.
- Jangan meminta atau menyebut data pribadi (nama, alamat, nomor telepon, sekolah).
- Jangan memakai format Markdown (tanpa **, #, atau tabel). Teks biasa saja; boleh baris baru.
- Jangan memakai LaTeX atau tanda $. Tulis langsung, mis. 6 − 9 = −3 dan (−5) × 2 = −10."""


def _bersihkan_pribadi(teks: str) -> str:
    """Menyamarkan pola data pribadi yang jelas (email, nomor telepon) sebelum dikirim ke AI."""
    teks = re.sub(r"[\w.+-]+@[\w-]+\.[\w.]+", "[email]", teks)
    return re.sub(r"(?:\+?62|0)8\d{7,11}", "[nomor]", teks)


def jawab_tanya(pertanyaan: str, konteks: str, riwayat: list[dict[str, str]]) -> str:
    """Menjawab pertanyaan siswa seputar materi. Identitas siswa tidak pernah ikut dikirim."""
    if not ai_aktif():
        raise GalatAi("Fitur AI belum diaktifkan di server.")
    pesan: list[dict[str, str]] = [{"role": "system", "content": PROMPT_TANYA}]
    if konteks.strip():
        pesan.append({"role": "system", "content": f"Bagian aplikasi yang sedang dibuka siswa: {_bersihkan_pribadi(konteks)}"})
    for r in riwayat[-6:]:
        pesan.append({"role": "assistant" if r["peran"] == "ai" else "user", "content": _bersihkan_pribadi(r["teks"])})
    pesan.append({"role": "user", "content": _bersihkan_pribadi(pertanyaan)})
    teks = _panggil_deepseek(pesan, json_saja=False, suhu=0.6)
    teks = re.sub(r"[*#`]+", "", teks or "").strip()
    if not teks:
        raise GalatAi("AI tidak memberi jawaban. Coba tanyakan lagi.")
    kata = teks.split()
    if len(kata) > 140:
        teks = " ".join(kata[:140]) + " …"
    return teks
