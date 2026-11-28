/**
 * Musik latar Game Laut: beberapa lagu yang dibuat langsung dengan Web Audio
 * (tanpa berkas lagu, jadi ringan dan tetap jalan offline). Siswa memilih lagunya.
 * HANYA dipakai di halaman Game Laut, tidak pernah di modul atau tes.
 */

// Frekuensi nada (Hz).
const N = {
  A2: 110.0, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};
const _ = 0;

/**
 * @typedef {Object} Lagu
 * @property {string} nama
 * @property {string} ikon
 * @property {number} ketukan  detik per 1/8
 * @property {number[]} bas  nada bas per birama
 * @property {number[][]} akor  4 nada arpeggio per birama
 * @property {number[][]} melodi  8 nada per birama (0 = diam)
 * @property {OscillatorType} suaraMelodi
 * @property {OscillatorType} suaraBas
 * @property {number} perkusi  kekuatan ketukan perkusi (0 = tanpa)
 * @property {boolean} [ayun]  ritme berayun (khas lagu pantai)
 */

/** @type {Record<string, Lagu>} */
export const LAGU = {
  ceria: {
    nama: 'Ceria',
    ikon: '😄',
    ketukan: 0.24,
    bas: [N.C3, N.G3 / 2, N.A2, N.F3 / 2],
    akor: [
      [N.C4, N.E4, N.G4, N.C5],
      [N.B3, N.D4, N.G4, N.B4],
      [N.C4, N.E4, N.A4, N.C5],
      [N.C4, N.F4, N.A4, N.C5],
    ],
    melodi: [
      [N.E5, _, N.G5, N.E5, N.D5, N.C5, N.D5, _],
      [N.D5, _, N.G5, _, N.F5, N.G5, N.A5, _],
      [N.A5, _, N.G5, N.E5, N.C5, _, N.E5, N.G5],
      [N.F5, _, N.E5, N.D5, N.C5, _, N.D5, _],
    ],
    suaraMelodi: 'triangle',
    suaraBas: 'square',
    perkusi: 0.06,
  },
  petualangan: {
    nama: 'Petualangan',
    ikon: '🏴‍☠️',
    ketukan: 0.2,
    bas: [N.A2, N.F3 / 2, N.C3, N.G3 / 2],
    akor: [
      [N.A3, N.C4, N.E4, N.A4],
      [N.F3, N.A3, N.C4, N.F4],
      [N.C4, N.E4, N.G4, N.C5],
      [N.G3, N.B3, N.D4, N.G4],
    ],
    melodi: [
      [N.A4, N.A4, N.C5, N.E5, _, N.D5, N.C5, _],
      [N.F5, _, N.E5, N.D5, N.C5, _, N.A4, _],
      [N.G4, N.C5, N.E5, _, N.G5, _, N.E5, N.C5],
      [N.D5, _, N.B4, N.G4, N.B4, _, N.D5, _],
    ],
    suaraMelodi: 'sawtooth',
    suaraBas: 'square',
    perkusi: 0.09,
  },
  santai: {
    nama: 'Santai',
    ikon: '🌊',
    ketukan: 0.36,
    bas: [N.C3, N.A2, N.F3 / 2, N.G3 / 2],
    akor: [
      [N.C4, N.G4, N.E4, N.G4],
      [N.A3, N.E4, N.C4, N.E4],
      [N.F3, N.C4, N.A3, N.C4],
      [N.G3, N.D4, N.B3, N.D4],
    ],
    melodi: [
      [N.E5, _, _, N.G5, _, _, N.E5, _],
      [N.C5, _, _, N.E5, _, N.D5, _, _],
      [N.A4, _, _, N.C5, _, _, N.A4, _],
      [N.B4, _, N.D5, _, _, N.G4, _, _],
    ],
    suaraMelodi: 'sine',
    suaraBas: 'sine',
    perkusi: 0,
  },
  pantai: {
    nama: 'Pantai',
    ikon: '🏝️',
    ketukan: 0.22,
    bas: [N.F3 / 2, N.C3, N.G3 / 2, N.C3],
    akor: [
      [N.F4, N.A4, N.C5, N.A4],
      [N.E4, N.G4, N.C5, N.G4],
      [N.D4, N.G4, N.B4, N.G4],
      [N.E4, N.G4, N.C5, N.G4],
    ],
    melodi: [
      [N.C5, _, N.A4, N.C5, _, N.D5, _, N.C5],
      [N.G4, _, _, N.E5, _, N.D5, N.C5, _],
      [N.B4, _, N.D5, _, N.G5, _, N.F5, _],
      [N.E5, _, N.D5, N.C5, _, N.G4, _, _],
    ],
    suaraMelodi: 'triangle',
    suaraBas: 'triangle',
    perkusi: 0.05,
    ayun: true,
  },
};

/** @type {AudioContext|null} */
let ac = null;
/** @type {GainNode|null} */
let utama = null;
let pewaktu = 0;
let birama = 0;
let jadwalBerikut = 0;
/** @type {Lagu} */
let lagu = LAGU.ceria;

function bunyi(frek, mulai, lama, keras, bentuk) {
  if (!ac || !utama || !frek) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = bentuk;
  osc.frequency.setValueAtTime(frek, mulai);
  g.gain.setValueAtTime(0.0001, mulai);
  g.gain.exponentialRampToValueAtTime(keras, mulai + Math.min(0.03, lama / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, mulai + lama);
  osc.connect(g).connect(utama);
  osc.start(mulai);
  osc.stop(mulai + lama + 0.05);
}

function ketuk(mulai, keras) {
  if (!ac || !utama || keras <= 0) return;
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

function jadwalkanBirama(t) {
  const i = birama % lagu.bas.length;
  const k8 = lagu.ketukan;
  const lembut = lagu.suaraMelodi === 'sawtooth' ? 0.035 : 0.07;
  for (let k = 0; k < 8; k++) {
    const w = t + k * k8 + (lagu.ayun && k % 2 ? k8 * 0.25 : 0);
    if (k % 2 === 0) bunyi(lagu.bas[i] * (k % 4 === 0 ? 1 : 2), w, k8 * 1.6, lagu.suaraBas === 'square' ? 0.1 : 0.16, lagu.suaraBas);
    bunyi(lagu.akor[i][k % 4], w, k8 * 0.9, 0.035, 'triangle');
    bunyi(lagu.melodi[i][k], w, k8 * 1.8, lembut, lagu.suaraMelodi);
    if (lagu.perkusi) ketuk(w, k % 4 === 2 ? lagu.perkusi : lagu.perkusi * 0.4);
  }
  birama++;
}

function penjadwal() {
  if (!ac) return;
  while (jadwalBerikut < ac.currentTime + 1.2) {
    jadwalkanBirama(jadwalBerikut);
    jadwalBerikut += lagu.ketukan * 8;
  }
}

/**
 * Mulai (atau ganti) lagu. Harus dipanggil dari ketukan siswa (aturan autoplay browser).
 * @param {string} [idLagu]
 */
export function mulaiMusik(idLagu = 'ceria') {
  lagu = LAGU[idLagu] || LAGU.ceria;
  try {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    if (pewaktu) hentikanMusik(0.15);
    if (!ac) ac = new AC();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    utama = ac.createGain();
    utama.gain.setValueAtTime(0.0001, ac.currentTime);
    utama.gain.exponentialRampToValueAtTime(0.5, ac.currentTime + 0.8);
    utama.connect(ac.destination);
    birama = 0;
    jadwalBerikut = ac.currentTime + 0.15;
    penjadwal();
    pewaktu = setInterval(penjadwal, 400);
  } catch {
    /* musik tidak boleh mengganggu permainan */
  }
}

/** Hentikan musik dengan memudar pelan. */
export function hentikanMusik(pudar = 0.5) {
  clearInterval(pewaktu);
  pewaktu = 0;
  if (ac && utama) {
    const g = utama;
    try {
      g.gain.cancelScheduledValues(ac.currentTime);
      g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + pudar);
      setTimeout(() => g.disconnect(), pudar * 1000 + 200);
    } catch {
      g.disconnect();
    }
  }
  utama = null;
}

export const musikJalan = () => pewaktu !== 0;

/**
 * Bunyi bip hitung mundur start (3, 2, 1 = bip pendek; MULAI = bip tinggi panjang).
 * @param {boolean} akhir
 */
export function bipHitung(akhir = false) {
  try {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    if (!ac) ac = new AC();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const t = ac.currentTime + 0.02;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(akhir ? 880 : 440, t);
    const lama = akhir ? 0.55 : 0.18;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + lama + 0.05);
  } catch {
    /* abaikan */
  }
}
