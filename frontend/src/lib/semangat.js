/**
 * Kalimat penyemangat saat siswa menjawab salah (latihan & cerita, bukan tes).
 * Singkat (≤ 8 kata), sapaan "kamu", menekankan bahwa salah adalah bagian dari belajar.
 */
export const KALIMAT_SEMANGAT = [
  'Tidak apa-apa, salah itu bagian dari belajar!',
  'Ayo coba lagi, kamu pasti bisa!',
  'Kesalahan membuat otakmu tumbuh lebih kuat.',
  'Hampir! Pelan-pelan saja, ya.',
  'Semua juara pernah salah. Coba lagi!',
  'Tarik napas, lalu periksa tandanya lagi.',
  'Kamu sudah berusaha. Satu langkah lagi!',
  'Jangan menyerah, kamu makin dekat!',
  'Salah itu wajar. Terus mencoba, ya!',
  'Aku percaya kamu bisa menemukannya!',
  'Coba buka petunjuknya, pasti membantu.',
  'Belajar dari kesalahan itu hebat!',
];

let terakhir = -1;

/** Kalimat acak, tidak sama dengan kalimat sebelumnya. */
export function kalimatSemangat() {
  let i = Math.floor(Math.random() * KALIMAT_SEMANGAT.length);
  if (i === terakhir) i = (i + 1) % KALIMAT_SEMANGAT.length;
  terakhir = i;
  return KALIMAT_SEMANGAT[i];
}
