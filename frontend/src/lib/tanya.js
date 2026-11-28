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
export async function kirimTanya(pertanyaan, konteks, riwayat) {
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
    return r.jawaban;
  } catch (e) {
    if (e?.name === 'AbortError') throw new Error('AI terlalu lama menjawab. Coba lagi sebentar lagi.');
    throw e;
  } finally {
    clearTimeout(batas);
  }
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
