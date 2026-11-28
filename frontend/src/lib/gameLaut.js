/**
 * Logika Game Laut: posisi pemain pada garis bilangan vertikal
 * (0 = permukaan laut, negatif = di bawah permukaan, positif = di atas).
 * Jawaban selalu dihitung mesin matematika (hitungEkspresi).
 */
import { hitungEkspresi } from './math/parser.js';
import { fmt, fmtOperand } from './math/format.js';

export const POSISI_MAKS = 6;
export const POSISI_MIN = -12;
export const JUMLAH_RONDE = 10;

/**
 * @typedef {Object} Ronde
 * @property {number} posisi  posisi awal
 * @property {string} ekspresi  mis. "−3 + (−4)"
 * @property {number} jawaban  posisi baru
 * @property {number[]} pilihan  4 pilihan, satu benar
 * @property {string} makna  arti gerakan dalam konteks laut
 */

const acak = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));

/**
 * @param {number} posisi
 * @param {() => number} [rng]
 * @returns {Ronde}
 */
export function buatRonde(posisi, rng = Math.random) {
  for (;;) {
    const op = rng() < 0.5 ? '+' : '−';
    const b = acak(rng, 1, 6) * (rng() < 0.5 ? -1 : 1);
    const ekspresi = `${fmt(posisi)} ${op} ${fmtOperand(b)}`;
    const jawaban = hitungEkspresi(ekspresi);
    if (jawaban === posisi || jawaban > POSISI_MAKS || jawaban < POSISI_MIN) continue;
    const naik = jawaban > posisi;
    const jarak = Math.abs(jawaban - posisi);
    const makna = `${naik ? 'Naik' : 'Turun'} ${jarak} m: dari ${fmt(posisi)} ke ${fmt(jawaban)}.`;
    // Pengecoh dari kesalahan umum: tanda b terbalik, hasil berlawanan tanda, meleset satu.
    const pengecoh = [op === '+' ? posisi - b : posisi + b, -jawaban, jawaban + 1, jawaban - 1, jawaban + 2];
    const pilihan = [jawaban];
    for (const p of pengecoh) if (!pilihan.includes(p) && pilihan.length < 4) pilihan.push(p);
    for (let i = pilihan.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pilihan[i], pilihan[j]] = [pilihan[j], pilihan[i]];
    }
    return { posisi, ekspresi, jawaban, pilihan, makna };
  }
}

/** @param {number} benar @returns {1|2|3} */
export function bintangGame(benar) {
  if (benar >= 8) return 3;
  if (benar >= 5) return 2;
  return 1;
}

// ---------- mode balapan ----------
// Bergiliran per soal (tanpa batas waktu): jawaban benar = maju 1 langkah,
// 3 benar beruntun = turbo maju 2. Lawan maju acak setiap ronde.

export const GARIS_FINIS = 8;
/** Paling banyak 10 soal per balapan; bila belum ada yang finis, pemenang dari total poin. */
export { MAKS_SOAL as MAKS_SOAL_BALAP } from './batasSoal.js';
/** Peluang tiap lawan maju per ronde (lawan 1 sedikit lebih cepat). */
export const PELUANG_LAWAN = [0.6, 0.45];

/**
 * Soal balapan: posisi awal acak di laut, lalu satu operasi.
 * @param {() => number} [rng]
 */
export function buatSoalBalap(rng = Math.random) {
  return buatRonde(acak(rng, -8, 4), rng);
}

/**
 * Langkah pemain setelah menjawab.
 * @param {boolean} benar
 * @param {number} beruntun  jumlah benar beruntun SETELAH jawaban ini
 */
export function langkahPemain(benar, beruntun) {
  if (!benar) return 0;
  return beruntun >= 3 ? 2 : 1;
}

/** @param {() => number} [rng] @returns {number[]} langkah tiap lawan (0/1) */
export function langkahLawan(rng = Math.random) {
  return PELUANG_LAWAN.map((p) => (rng() < p ? 1 : 0));
}

/**
 * Peringkat akhir pemain (1 = juara). Jika seri, pemain didahulukan.
 * @param {number} pemain @param {number[]} lawan
 */
export function peringkat(pemain, lawan) {
  return 1 + lawan.filter((l) => l > pemain).length;
}

/** @param {string} skin @returns {string[]} dua hewan lawan selain skin pemain */
export function pilihLawan(skin, semua) {
  return semua.filter((s) => s !== skin).slice(0, 2);
}

// ---------- sistem poin (penentu pemenang) ----------
// Jawaban benar = 10 poin + bonus beruntun 5 per jawaban beruntun (maks. +15).
// Lawan mendapat 10 poin setiap maju. Saat balapan selesai, bonus finis
// diberikan menurut posisi di lintasan (terdepan 30, kedua 20, ketiga 10;
// posisi sama mendapat bonus sama). Pemenang = total poin tertinggi.

export const POIN_BENAR = 10;
export const BONUS_FINIS = [30, 20, 10];

/** @param {boolean} benar @param {number} beruntun  benar beruntun setelah jawaban ini */
export function poinJawaban(benar, beruntun) {
  if (!benar) return 0;
  return POIN_BENAR + 5 * Math.min(Math.max(beruntun - 1, 0), 3);
}

/**
 * Hasil akhir: bonus finis per posisi lintasan, total, lalu urutan juara.
 * Bila total sama, pemain didahulukan.
 * @param {{id:string, poin:number, langkah:number, pemain?:boolean}[]} pembalap
 * @returns {{id:string, poin:number, langkah:number, pemain?:boolean, bonus:number, total:number, juara:number}[]}
 */
export function hasilAkhir(pembalap) {
  const urutLangkah = [...new Set(pembalap.map((p) => p.langkah))].sort((a, b) => b - a);
  const dengan = pembalap.map((p) => {
    const bonus = BONUS_FINIS[urutLangkah.indexOf(p.langkah)] ?? 0;
    return { ...p, bonus, total: p.poin + bonus };
  });
  dengan.sort((a, b) => b.total - a.total || (b.pemain ? 1 : 0) - (a.pemain ? 1 : 0));
  return dengan.map((p, i) => ({ ...p, juara: i + 1 }));
}
