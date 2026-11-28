/**
 * Lapisan model pembelajaran Rigorous Mathematical Thinking (RMT),
 * Kinard & Kozulin (2008), Cambridge University Press.
 *
 * Ringkasan yang dipakai di aplikasi (lihat docs/10-RMT.md):
 * - Fungsi kognitif = tindakan berpikir yang disadari, punya nama & arti (Bab 4, Tabel 4.1).
 * - Alat psikologis khas matematika: garis bilangan, tabel, simbol, bahasa matematika (Bab 5).
 * - Tiga fase: I pengembangan kognitif, II konten sebagai proses, III praktik konstruksi konsep (Bab 5).
 * - Mediasi (MLE): intensionalitas, makna, transendensi, rasa mampu (Bab 4).
 * - Aktivitas belajar: analisis tugas → rencana → refleksi & evaluasi diri (Bab 3).
 *
 * Teks di sini adalah lapisan pedagogi, bukan materi; materi & soal tetap di src/content.
 */

/**
 * @typedef {Object} FungsiKognitif
 * @property {string} nama  nama fungsi kognitif dalam Bahasa Indonesia
 * @property {string} arti  arti singkat (≤ 15 kata)
 * @property {1|2|3} tingkat  1 = umum, 2 = kuantitatif & teliti, 3 = logis matematis
 */

/** @type {Record<string, FungsiKognitif>} */
export const FUNGSI_KOGNITIF = {
  melabeli: { nama: 'Memberi nama & membayangkan', arti: 'Memberi nama sesuai cirinya dan membayangkannya di kepala.', tingkat: 1 },
  membandingkan: { nama: 'Membandingkan', arti: 'Mencari persamaan dan perbedaan berdasarkan satu ciri yang dipilih.', tingkat: 1 },
  menelusuri: { nama: 'Menelusuri dengan teratur', arti: 'Mengumpulkan informasi lengkap dengan cara yang terencana.', tingkat: 1 },
  duaSumber: { nama: 'Memakai lebih dari satu informasi', arti: 'Memikirkan dua hal sekaligus, mis. tanda dan besar bilangan.', tingkat: 1 },
  kode: { nama: 'Menyandi & membaca sandi', arti: 'Mengubah makna menjadi simbol, dan membaca makna dari simbol.', tingkat: 1 },
  ketetapan: { nama: 'Menjaga ketetapan', arti: 'Melihat apa yang tetap sama saat hal lain berubah.', tingkat: 2 },
  uraiSatukan: { nama: 'Mengurai & menyatukan', arti: 'Memecah bilangan menjadi bagian, lalu menyatukannya kembali.', tingkat: 2 },
  teliti: { nama: 'Bersikap teliti', arti: 'Fokus dan tepat: tanda, urutan, dan hitungan diperiksa.', tingkat: 2 },
  ingatPengetahuan: { nama: 'Mengaktifkan pengetahuan lama', arti: 'Menghubungkan soal baru dengan yang sudah kamu kuasai.', tingkat: 3 },
  buktiLogis: { nama: 'Memberi bukti logis', arti: 'Memberi alasan matematis yang masuk akal untuk jawabanmu.', tingkat: 3 },
  rumuskanMasalah: { nama: 'Merumuskan masalah', arti: 'Mencari tahu dengan tepat apa yang ditanyakan dan harus dikerjakan.', tingkat: 3 },
  hipotetis: { nama: 'Berpikir hipotetis', arti: 'Menduga "jika … maka …", lalu mengujinya dengan bukti.', tingkat: 3 },
  pola: { nama: 'Berpikir induktif-deduktif', arti: 'Menemukan aturan dari pola, lalu memakainya pada soal lain.', tingkat: 3 },
};

/**
 * @typedef {Object} RencanaModul
 * @property {string[]} fungsi  kunci FUNGSI_KOGNITIF yang dilatih
 * @property {string} alat  alat berpikir (alat psikologis) utama
 * @property {string} makna  mengapa materi ini penting (mediasi makna)
 * @property {string} transendensi  ke mana ide ini bisa dibawa (mediasi transendensi)
 */

/** @type {Record<string, RencanaModul>} */
export const RENCANA_MODUL = {
  M0: {
    fungsi: ['melabeli', 'membandingkan', 'kode'],
    alat: 'Garis bilangan: jarak sama, makin ke kanan makin besar.',
    makna: 'Bilangan negatif dipakai untuk suhu, utang, dan kedalaman.',
    transendensi: 'Cara membandingkan ini juga dipakai untuk pecahan nanti.',
  },
  M1: {
    fungsi: ['uraiSatukan', 'duaSumber', 'teliti'],
    alat: 'Garis bilangan: positif melangkah ke kanan, negatif ke kiri.',
    makna: 'Menjumlah dipakai saat suhu naik turun atau saldo berubah.',
    transendensi: 'Menyatukan bagian menjadi satu juga inti aljabar.',
  },
  M2: {
    fungsi: ['ketetapan', 'ingatPengetahuan', 'buktiLogis'],
    alat: 'Garis bilangan dan bentuk a − b = a + (−b).',
    makna: 'Mengurangi dipakai untuk mencari selisih suhu atau ketinggian.',
    transendensi: 'Mengubah bentuk tanpa mengubah nilai adalah kunci persamaan.',
  },
  M3: {
    fungsi: ['pola', 'ketetapan', 'buktiLogis'],
    alat: 'Tabel pola: amati hasil saat pengali berkurang satu-satu.',
    makna: 'Perkalian dipakai untuk perubahan yang berulang sama besar.',
    transendensi: 'Membaca pola dari tabel dipakai untuk fungsi di SMA.',
  },
  M4: {
    fungsi: ['hipotetis', 'ingatPengetahuan', 'teliti'],
    alat: 'Hubungan kali-bagi: jika a × b = c, maka c : b = a.',
    makna: 'Pembagian dipakai untuk membagi perubahan secara rata.',
    transendensi: 'Operasi kebalikan dipakai untuk menyelesaikan persamaan.',
  },
  M5: {
    fungsi: ['rumuskanMasalah', 'menelusuri', 'teliti'],
    alat: 'Bahasa matematika: urutan operasi dan tanda kurung.',
    makna: 'Urutan operasi membuat semua orang mendapat hasil yang sama.',
    transendensi: 'Urutan operasi berlaku di kalkulator dan rumus mana pun.',
  },
  M6: {
    fungsi: ['rumuskanMasalah', 'kode', 'buktiLogis'],
    alat: 'Kalimat matematika: ubah cerita menjadi simbol, lalu tafsirkan.',
    makna: 'Soal cerita melatih memakai matematika di kehidupan nyata.',
    transendensi: 'Langkah ini sama untuk masalah keuangan dan sains.',
  },
  M7: {
    fungsi: ['rumuskanMasalah', 'duaSumber', 'buktiLogis'],
    alat: 'Tabel dan garis bilangan untuk membaca data konteks.',
    makna: 'Literasi matematika membantumu mengambil keputusan yang tepat.',
    transendensi: 'Membaca data dan menilai alasan berguna di semua pelajaran.',
  },
};

/** Fase RMT untuk tiap tahap modul. */
export const FASE_TAHAP = {
  orientasi: { fase: 'Fase I', nama: 'Tujuan & pengetahuan awal' },
  kartu: { fase: 'Fase II', nama: 'Membangun konsep' },
  contoh: { fase: 'Fase II', nama: 'Menemukan pola' },
  latihan: { fase: 'Fase III', nama: 'Praktik konstruksi konsep' },
  jelaskan: { fase: 'Fase III', nama: 'Bukti logis' },
  literasi: { fase: 'Fase III', nama: 'Ide di konteks baru' },
  refleksi: { fase: 'Refleksi', nama: 'Evaluasi diri' },
};

/**
 * Rencana RMT sebuah modul, dengan fungsi kognitif yang sudah diuraikan.
 * @param {string} modulId
 * @returns {(RencanaModul & {daftarFungsi: (FungsiKognitif & {kunci:string})[]}) | null}
 */
export function rencanaModul(modulId) {
  const r = RENCANA_MODUL[modulId];
  if (!r) return null;
  return { ...r, daftarFungsi: r.fungsi.map((k) => ({ kunci: k, ...FUNGSI_KOGNITIF[k] })) };
}

/** Pertanyaan pemandu RMT (mediasi) untuk Tanya AI, sesuai siklus aktivitas belajar. */
export const PERTANYAAN_RMT = [
  'Apa sebenarnya yang ditanyakan di sini?',
  'Pengetahuan lama apa yang bisa kupakai?',
  'Bagaimana garis bilangan membantuku di sini?',
  'Apa bukti logis bahwa jawabannya benar?',
  'Di mana lagi ide ini bisa dipakai?',
];
