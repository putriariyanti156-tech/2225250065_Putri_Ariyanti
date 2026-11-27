/**
 * Bunyi umpan balik singkat (benar/salah), dibuat langsung dengan Web Audio API:
 * tanpa berkas audio, jadi tetap bekerja offline dan ringan untuk HP murah.
 *
 * - Hanya berbunyi setelah siswa memeriksa jawaban (bukan otomatis).
 * - Bisa dimatikan di Pengaturan (pengaturan.suara). Tidak dipakai di tes penelitian.
 */
import { ambilPengaturan } from './db.js';

/** @type {AudioContext|null} */
let konteks = null;

function ambilKonteks() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  if (!konteks) konteks = new AC();
  if (konteks.state === 'suspended') konteks.resume().catch(() => {});
  return konteks;
}

/**
 * @param {AudioContext} ac
 * @param {{frek:number, mulai:number, lama:number, bentuk?:OscillatorType, keras?:number}} nada
 */
function nada(ac, { frek, mulai, lama, bentuk = 'triangle', keras = 0.16 }) {
  const t = ac.currentTime + mulai;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = bentuk;
  osc.frequency.setValueAtTime(frek, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(keras, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + lama + 0.02);
}

const POLA = {
  // Naik ceria: do – mi – sol.
  benar: [
    { frek: 523.25, mulai: 0, lama: 0.14 },
    { frek: 659.25, mulai: 0.09, lama: 0.14 },
    { frek: 783.99, mulai: 0.18, lama: 0.26 },
  ],
  // Turun lembut (tidak mengagetkan): mi – do.
  salah: [
    { frek: 329.63, mulai: 0, lama: 0.18, bentuk: 'sine', keras: 0.14 },
    { frek: 261.63, mulai: 0.14, lama: 0.26, bentuk: 'sine', keras: 0.14 },
  ],
};

/**
 * Membunyikan umpan balik bila suara diaktifkan. Galat apa pun diabaikan
 * agar tidak mengganggu belajar.
 * @param {'benar'|'salah'} jenis
 */
export async function bunyikan(jenis) {
  try {
    const atur = await ambilPengaturan();
    if (atur.suara === false) return;
    const ac = ambilKonteks();
    if (!ac) return;
    POLA[jenis]?.forEach((n) => nada(ac, n));
  } catch {
    /* suara bersifat tambahan */
  }
}
