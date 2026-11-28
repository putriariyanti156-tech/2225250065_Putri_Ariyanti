/**
 * Musik latar Game Laut: lagu ceria bertempo cepat yang dibuat langsung dengan Web Audio
 * (tanpa berkas lagu, jadi ringan dan tetap jalan offline).
 * HANYA dipakai di halaman Game Laut, tidak pernah di modul atau tes (aturan CLT).
 */

const KETUKAN = 0.24; // detik per ketukan 1/8 (≈ 125 BPM, ceria)

/** Progresi akor mayor yang riang: C – G – Am – F (nada dasar bas). */
const BAS = [130.81, 98.0, 110.0, 87.31];
/** Nada akor untuk arpeggio per birama. */
const AKOR = [
  [261.63, 329.63, 392.0, 523.25],
  [246.94, 293.66, 392.0, 493.88],
  [261.63, 329.63, 440.0, 523.25],
  [261.63, 349.23, 440.0, 523.25],
];
/** Melodi 4 birama × 8 ketukan (0 = diam), di tangga nada C mayor. */
const MELODI = [
  [659.25, 0, 783.99, 659.25, 587.33, 523.25, 587.33, 0],
  [587.33, 0, 783.99, 0, 739.99, 783.99, 880.0, 0],
  [880.0, 0, 783.99, 659.25, 523.25, 0, 659.25, 783.99],
  [698.46, 0, 659.25, 587.33, 523.25, 0, 587.33, 0],
];

/** @type {AudioContext|null} */
let ac = null;
/** @type {GainNode|null} */
let utama = null;
let pewaktu = 0;
let birama = 0;
let jadwalBerikut = 0;

function bunyi(frek, mulai, lama, keras, bentuk = 'triangle') {
  if (!ac || !utama) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = bentuk;
  osc.frequency.setValueAtTime(frek, mulai);
  g.gain.setValueAtTime(0.0001, mulai);
  g.gain.exponentialRampToValueAtTime(keras, mulai + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, mulai + lama);
  osc.connect(g).connect(utama);
  osc.start(mulai);
  osc.stop(mulai + lama + 0.05);
}

/** Ketukan perkusi ringan (derau pendek) untuk rasa "balapan". */
function ketuk(mulai, keras) {
  if (!ac || !utama) return;
  const panjang = Math.floor(ac.sampleRate * 0.05);
  const buf = ac.createBuffer(1, panjang, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < panjang; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / panjang);
  const src = ac.createBufferSource();
  const g = ac.createGain();
  src.buffer = buf;
  g.gain.setValueAtTime(keras, mulai);
  src.connect(g).connect(utama);
  src.start(mulai);
}

/** Menjadwalkan satu birama (8 ketukan): bas, arpeggio, melodi, perkusi. */
function jadwalkanBirama(t) {
  const i = birama % 4;
  for (let k = 0; k < 8; k++) {
    const w = t + k * KETUKAN;
    if (k % 2 === 0) bunyi(BAS[i] * (k % 4 === 0 ? 1 : 2), w, KETUKAN * 1.6, 0.12, 'square');
    bunyi(AKOR[i][k % 4], w, KETUKAN * 0.9, 0.035, 'triangle');
    const m = MELODI[i][k];
    if (m) bunyi(m, w, KETUKAN * 1.8, 0.07, 'triangle');
    ketuk(w, k % 4 === 2 ? 0.08 : 0.03);
  }
  birama++;
}

function penjadwal() {
  if (!ac) return;
  while (jadwalBerikut < ac.currentTime + 1.2) {
    jadwalkanBirama(jadwalBerikut);
    jadwalBerikut += KETUKAN * 8;
  }
}

/** Mulai musik. Harus dipanggil dari ketukan siswa (aturan autoplay browser). */
export function mulaiMusik() {
  try {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC || pewaktu) return;
    if (!ac) ac = new AC();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    utama = ac.createGain();
    utama.gain.setValueAtTime(0.0001, ac.currentTime);
    utama.gain.exponentialRampToValueAtTime(0.5, ac.currentTime + 0.8);
    utama.connect(ac.destination);
    birama = 0;
    jadwalBerikut = ac.currentTime + 0.1;
    penjadwal();
    pewaktu = setInterval(penjadwal, 400);
  } catch {
    /* musik tidak boleh mengganggu permainan */
  }
}

/** Hentikan musik dengan memudar pelan. */
export function hentikanMusik() {
  clearInterval(pewaktu);
  pewaktu = 0;
  if (ac && utama) {
    const g = utama;
    try {
      g.gain.cancelScheduledValues(ac.currentTime);
      g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.5);
      setTimeout(() => g.disconnect(), 700);
    } catch {
      g.disconnect();
    }
  }
  utama = null;
}

export const musikJalan = () => pewaktu !== 0;
