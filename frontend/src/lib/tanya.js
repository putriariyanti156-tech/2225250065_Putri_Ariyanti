/**
 * Tanya AI: siswa bertanya bebas tentang bagian aplikasi yang sedang dibuka.
 *
 * - Konteks halaman (modul, kartu, soal yang dikerjakan) dicatat lewat useKonteksTanya()
 *   agar AI tahu apa yang ditanyakan. Tidak ada identitas siswa di dalamnya.
 * - Pertanyaan dikirim ke backend (/api/ai/tanya), yang meneruskannya ke DeepSeek.
 *   Kunci API hanya di server.
 * - Setiap hitungan "a op b = c" di jawaban AI diperiksa ulang oleh mesin matematika
 *   (lib/math), karena mesin itulah sumber kebenaran perhitungan.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { hitungEkspresi } from './math/parser.js';
import { fmt } from './math/format.js';
import { panggil } from './api.js';
import { ambilProfil } from './db.js';

// ---------- konteks halaman (tumpukan: komponen terdalam yang terakhir dipasang menang) ----------

/** @type {{id:number, teks:string, tingkat:number}[]} */
let tumpukan = [];
let nomor = 0;
const pendengar = new Set();
const beritahu = () => pendengar.forEach((f) => f());

/**
 * Mencatat konteks bagian yang sedang dibuka selama komponen terpasang.
 * @param {string|null|undefined} teks
 * @param {number} [tingkat] 0 = halaman, 1 = bagian di dalamnya (kartu/soal). Diurutkan dari umum ke rinci.
 */
export function useKonteksTanya(teks, tingkat = 0) {
  useEffect(() => {
    if (!teks) return undefined;
    const id = ++nomor;
    tumpukan = [...tumpukan, { id, teks: String(teks).slice(0, 700), tingkat }].sort((x, y) => x.tingkat - y.tingkat || x.id - y.id);
    beritahu();
    return () => {
      tumpukan = tumpukan.filter((k) => k.id !== id);
      beritahu();
    };
  }, [teks, tingkat]);
}

/** Konteks yang sedang aktif (gabungan dari luar ke dalam, mis. "Modul 2 › Latihan › Soal: …"). */
export function useKonteksAktif() {
  return useSyncExternalStore(
    (f) => {
      pendengar.add(f);
      return () => pendengar.delete(f);
    },
    () => tumpukan.map((k) => k.teks).join(' › '),
  );
}

// ---------- privasi ----------

const POLA_PRIBADI = [/[\w.+-]+@[\w-]+\.[\w.]+/g, /(?:\+?62|0)8\d{7,11}/g];

/** Menyamarkan email & nomor telepon sebelum dikirim. */
export function samarkanPribadi(teks) {
  return POLA_PRIBADI.reduce((t, p, i) => t.replace(p, i === 0 ? '[email]' : '[nomor]'), teks);
}

export const adaDataPribadi = (teks) => POLA_PRIBADI.some((p) => new RegExp(p.source).test(teks));

// ---------- pemeriksa hitungan ----------

const ANGKA = String.raw`\(?[−\-–]?\d+\)?`;
const OP = String.raw`[+−\-–×x*:÷/]`;
const POLA_HITUNG = new RegExp(String.raw`(${ANGKA}(?:\s*${OP}\s*${ANGKA})+)\s*=\s*([−\-–]?\d+)(?![\d.,]*\s*${OP}\s*\d)`, 'g');

/**
 * Mencari hitungan "a op b (op c …) = hasil" di teks dan memeriksanya dengan mesin matematika.
 * Hanya hitungan yang terbaca & bernilai bulat yang diperiksa.
 * @param {string} teks
 * @returns {{ditulis:string, seharusnya:string}[]} daftar hitungan yang KELIRU
 */
export function periksaHitungan(teks) {
  const keliru = [];
  for (const m of teks.matchAll(POLA_HITUNG)) {
    const kiri = m[1].trim();
    const ditulis = Number(m[2].replace(/[−–]/g, '-'));
    let benar;
    try {
      benar = hitungEkspresi(kiri);
    } catch {
      continue; // tidak terbaca / bukan bilangan bulat: lewati
    }
    if (benar !== ditulis) keliru.push({ ditulis: `${kiri} = ${fmt(ditulis)}`, seharusnya: `${kiri} = ${fmt(benar)}` });
  }
  return keliru;
}

// ---------- kirim pertanyaan ----------

/**
 * @typedef {{peran:'siswa'|'ai', teks:string}} Pesan
 * @param {string} pertanyaan
 * @param {string} konteks
 * @param {Pesan[]} riwayat
 * @returns {Promise<string>}
 */
// ---------- kunci DeepSeek di perangkat (tanpa server) ----------
// Pemilik perangkat menempel kuncinya sendiri di Pengaturan. Kunci hanya disimpan di
// localStorage perangkat ini, tidak pernah di-commit atau dikirim ke server Bilabul.

const KUNCI_LOKAL = 'bilabul_kunci_deepseek';
const pendengarKunci = new Set();

export function ambilKunciAi() {
  try {
    return localStorage.getItem(KUNCI_LOKAL) || '';
  } catch {
    return '';
  }
}

export function aturKunciAi(kunci) {
  try {
    const bersih = (kunci || '').replace(/[\s"'`\u200B-\u200D\uFEFF]/g, '');
    if (bersih) localStorage.setItem(KUNCI_LOKAL, bersih);
    else localStorage.removeItem(KUNCI_LOKAL);
  } catch {
    /* penyimpanan diblokir browser */
  }
  pendengarKunci.forEach((f) => f());
}

export function useKunciAi() {
  return useSyncExternalStore(
    (f) => {
      pendengarKunci.add(f);
      return () => pendengarKunci.delete(f);
    },
    ambilKunciAi,
    () => '',
  );
}

/** Mengambil pesan galat dari balasan API (format OpenAI maupun Google). */
async function bacaPesanGalat(res) {
  try {
    const t = await res.text();
    const j = JSON.parse(t);
    const e = Array.isArray(j) ? j[0]?.error : j?.error;
    return String(e?.message || t).trim();
  } catch {
    return '';
  }
}

/**
 * Model Gemini gratis, dicoba berurutan bila salah satu tidak tersedia/penuh.
 * Flash-Lite didahulukan: paling cepat karena menjawab tanpa tahap "berpikir".
 */
const MODEL_GEMINI = ['gemini-flash-lite-latest', 'gemini-2.5-flash-lite', 'gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash'];

/** Model yang terakhir berhasil; dicoba pertama agar tidak mengulang model yang gagal. */
let modelTerakhir = '';

/** @returns {'gemini'|'deepseek'|''} */
export function jenisKunciAi(kunci) {
  const k = (kunci || '').trim();
  if (k.startsWith('AIza') || k.startsWith('AQ.')) return 'gemini'; // AQ. = format kunci Google yang baru
  if (k.startsWith('sk-')) return 'deepseek';
  return '';
}

/** Sama dengan PROMPT_TANYA di backend/app/ai.py (mediator RMT). */
const PROMPT_TANYA = `Kamu adalah teman belajar matematika di aplikasi Bilabul untuk siswa SMP di Indonesia.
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
- Jangan memakai LaTeX atau tanda $. Tulis langsung, mis. 6 − 9 = −3 dan (−5) × 2 = −10.`;

async function tanyaLangsung(kunci, pertanyaan, konteks, riwayat, signal) {
  const pesan = [{ role: 'system', content: PROMPT_TANYA }];
  if (konteks.trim()) pesan.push({ role: 'system', content: `Bagian aplikasi yang sedang dibuka siswa: ${samarkanPribadi(konteks.slice(0, 800))}` });
  for (const r of riwayat.slice(-6)) pesan.push({ role: r.peran === 'ai' ? 'assistant' : 'user', content: samarkanPribadi(r.teks.slice(0, 1200)) });
  pesan.push({ role: 'user', content: samarkanPribadi(pertanyaan).slice(0, 400) });
  const gemini = jenisKunciAi(kunci) === 'gemini';
  const url = gemini ? 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions' : 'https://api.deepseek.com/chat/completions';
  const model = gemini ? [...new Set([modelTerakhir, ...MODEL_GEMINI].filter(Boolean))] : ['deepseek-chat'];
  let res;
  let pesanGalat = '';
  for (const m of model) {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${kunci}` },
      body: JSON.stringify({ model: m, messages: pesan, temperature: 0.6, max_tokens: gemini ? 800 : 400 }),
      signal,
    });
    if (res.ok) {
      if (gemini) modelTerakhir = m;
      break;
    }
    pesanGalat = await bacaPesanGalat(res);
    // model sudah tidak tersedia → coba model berikutnya
    const modelTakAda = res.status === 404 || (res.status === 400 && /model/i.test(pesanGalat) && !/api key|auth key/i.test(pesanGalat));
    const modelPenuh = [429, 500, 503].includes(res.status); // kuota/antrean per model → model lain mungkin lowong
    if (!modelTakAda && !modelPenuh) break;
  }
  const nama = gemini ? 'Gemini' : 'DeepSeek';
  if (res.status === 401 || /api key|api_key|auth key|authorization/i.test(pesanGalat)) {
    throw new Error(`Kunci ${nama} ditolak: "${pesanGalat.slice(0, 120)}". Salin ulang kuncinya di Pengaturan.`);
  }
  if (res.status === 402) throw new Error('Saldo DeepSeek habis. Pakai kunci Gemini yang gratis, atau isi saldo.');
  if (res.status === 429) throw new Error('Terlalu banyak pertanyaan. Tunggu sebentar, lalu coba lagi.');
  if (res.status === 503 || res.status === 500) throw new Error('Server AI sedang penuh. Tunggu 1 menit, lalu kirim lagi.');
  if (!res.ok) throw new Error(`Tanya AI bermasalah (${res.status}): ${pesanGalat.slice(0, 150) || 'coba lagi sebentar lagi.'}`);
  const data = await res.json();
  let teks = rapikanTeksAi(data?.choices?.[0]?.message?.content || '');
  if (!teks) throw new Error('AI tidak memberi jawaban. Coba tanyakan lagi.');
  const kata = teks.split(/\s+/);
  if (kata.length > 140) teks = `${kata.slice(0, 140).join(' ')} …`;
  return teks;
}

export async function kirimTanya(pertanyaan, konteks, riwayat) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Tanya AI butuh internet. Sambungkan dulu, lalu coba lagi.');
  }
  const kunci = ambilKunciAi();
  if (kunci) {
    const kendali = new AbortController();
    const batas = setTimeout(() => kendali.abort(), 30_000);
    try {
      return await tanyaLangsung(kunci, pertanyaan, konteks, riwayat, kendali.signal);
    } catch (e) {
      if (e?.name === 'AbortError') throw new Error('AI terlalu lama menjawab. Coba lagi sebentar lagi.');
      if (e instanceof TypeError) throw new Error('Tidak bisa terhubung ke DeepSeek. Periksa internet.');
      throw e;
    } finally {
      clearTimeout(batas);
    }
  }
  const profil = await ambilProfil();
  if (!profil?.tokenPerangkat) {
    throw new Error('Tanya AI bisa dipakai setelah kamu bergabung ke kelas (menu Pengaturan).');
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Tanya AI butuh internet. Sambungkan dulu, lalu coba lagi.');
  }
  const kendali = new AbortController();
  const batas = setTimeout(() => kendali.abort(), 30_000);
  try {
    const r = await panggil('/api/ai/tanya', {
      data: {
        pertanyaan: samarkanPribadi(pertanyaan).slice(0, 400),
        konteks: konteks.slice(0, 800),
        riwayat: riwayat.slice(-6).map((p) => ({ peran: p.peran, teks: p.teks.slice(0, 1200) })),
      },
      tokenPerangkat: profil.tokenPerangkat,
      signal: kendali.signal,
    });
    return rapikanTeksAi(r.jawaban);
  } catch (e) {
    if (e?.name === 'AbortError') throw new Error('AI terlalu lama menjawab. Coba lagi sebentar lagi.');
    throw e;
  } finally {
    clearTimeout(batas);
  }
}

/**
 * Merapikan jawaban AI agar mudah dibaca siswa: tanpa LaTeX/$ dan Markdown,
 * kali = ×, bagi = :, minus = − (U+2212).
 * @param {string} teks
 */
export function rapikanTeksAi(teks) {
  let t = String(teks || '');
  t = t.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1 : $2');
  t = t.replace(/\\text\{([^{}]*)\}/g, '$1');
  t = t.replace(/\\(times|cdot)/g, '×').replace(/\\div/g, ':').replace(/\\(left|right)/g, '');
  t = t.replace(/\\\(|\\\)|\\\[|\\\]/g, '');
  t = t.replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '');
  t = t.replace(/\$+/g, '');
  t = t.replace(/[*#`]+/g, '');
  t = t.replace(/(\d|\))\s*\*\s*(?=[\d(−-])/g, '$1 × ');
  t = t.replace(/(\d|\))\s+-\s+(?=[\d(−])/g, '$1 − ');
  t = t.replace(/(^|[\s(=:×+−])-(?=\d)/gm, '$1−');
  return t.replace(/[ \t]{2,}/g, ' ').trim();
}

// ---------- buka/tutup panel (satu panel untuk seluruh aplikasi) ----------

let panelTerbuka = false;
const pendengarPanel = new Set();

export function aturPanelTanya(buka) {
  panelTerbuka = buka;
  pendengarPanel.forEach((f) => f());
}

export function usePanelTanya() {
  return useSyncExternalStore(
    (f) => {
      pendengarPanel.add(f);
      return () => pendengarPanel.delete(f);
    },
    () => panelTerbuka,
  );
}

/** Rute tempat Tanya AI disembunyikan: tes penelitian (tanpa bantuan), awal, dan dasbor guru. */
export const tanpaTanya = (jalur) => jalur.startsWith('/tes') || jalur.startsWith('/mulai') || jalur.startsWith('/guru');
