/**
 * "Petualangan Cerita": soal cerita bilangan bulat dengan tema pilihan siswa.
 *
 * - Bilangan & jawaban dibuat oleh mesin matematika (lib/math), BUKAN oleh AI.
 * - Bila siswa sudah bergabung ke kelas dan server punya kunci DeepSeek, cerita
 *   ditulis AI agar selalu baru. Balasan AI diperiksa di sini; bila gagal/ragu,
 *   atau saat offline, dipakai cerita bawaan di bawah.
 */
import { hitungEkspresi } from './math/parser.js';
import { fmt, fmtOperand } from './math/format.js';
import { panggil } from './api.js';
import { ambilProfil } from './db.js';

/**
 * @typedef {'suhu'|'laut'|'lift'|'game'|'kuis'|'warung'|'pendaki'} Tema
 * @typedef {'+'|'−'|'×'|':'} Operasi
 * @typedef {'tambahKurang'|'kaliBagi'|'campuran'} Level
 * @typedef {{operasi:Operasi, a:number, b:number, jawaban:number, model:string}} SoalCerita
 * @typedef {{cerita:string, pertanyaan:string, tafsir:string, sumber:'ai'|'bawaan'}} NaskahCerita
 */

/** @type {{id:Tema, ikon:string, nama:string}[]} */
export const TEMA = [
  { id: 'suhu', ikon: '🌡️', nama: 'Suhu' },
  { id: 'laut', ikon: '🌊', nama: 'Laut' },
  { id: 'lift', ikon: '🏢', nama: 'Lift gedung' },
  { id: 'game', ikon: '🎮', nama: 'Skor game' },
  { id: 'kuis', ikon: '🏆', nama: 'Cerdas cermat' },
  { id: 'warung', ikon: '🛒', nama: 'Warung kelas' },
  { id: 'pendaki', ikon: '🧗', nama: 'Pendakian' },
];

/** @type {{id:Level, nama:string}[]} */
export const LEVEL = [
  { id: 'tambahKurang', nama: 'Tambah & kurang' },
  { id: 'kaliBagi', nama: 'Kali & bagi' },
  { id: 'campuran', nama: 'Campuran' },
];

const acak = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const acakBukanNol = (min, max) => {
  for (;;) {
    const v = acak(min, max);
    if (v !== 0) return v;
  }
};

/**
 * Membuat soal acak. Untuk × dan :, bilangan pengali/pembagi selalu positif
 * (banyaknya kali/bagian) agar ceritanya masuk akal.
 * @param {Level} level
 * @returns {SoalCerita}
 */
export function buatSoal(level) {
  const pilihan = level === 'tambahKurang' ? ['+', '−'] : level === 'kaliBagi' ? ['×', ':'] : ['+', '−', '×', ':'];
  /** @type {Operasi} */
  const operasi = pilihan[acak(0, pilihan.length - 1)];
  let a;
  let b;
  if (operasi === '+') {
    a = acak(-20, 20);
    b = acakBukanNol(-15, 15);
  } else if (operasi === '−') {
    a = acak(-20, 20);
    b = acakBukanNol(-20, 20);
  } else if (operasi === '×') {
    a = acak(2, 9);
    b = acakBukanNol(-9, 9);
  } else {
    b = acak(2, 9);
    a = b * acakBukanNol(-9, 9);
  }
  const model = `${fmt(a)} ${operasi} ${fmtOperand(b)}`;
  return { operasi, a, b, jawaban: hitungEkspresi(model), model };
}

const arah = (v, naik = 'naik', turun = 'turun') => (v > 0 ? naik : turun);
const banding = (r, lebih, kurang, sama) => (r > 0 ? `${r} ${lebih}` : r < 0 ? `${-r} ${kurang}` : sama);

/** Cerita bawaan (offline). Tiap tema & operasi punya beberapa versi: (a, b, r) → naskah. */
const BAWAAN_1 = {
  suhu: {
    '+': (a, b, r) => ({
      cerita: `Pagi ini suhu di puncak gunung ${fmt(a)}°C. Menjelang siang, suhu ${arah(b)} ${Math.abs(b)}°C.`,
      pertanyaan: 'Berapa suhu menjelang siang?',
      tafsir: `Suhu menjelang siang ${fmt(r)}°C${r < 0 ? `, yaitu ${-r}°C di bawah nol` : ''}.`,
    }),
    '−': (a, b, r) => ({
      cerita: `Suhu di kota A ${fmt(a)}°C. Suhu di kota B ${fmt(b)}°C.`,
      pertanyaan: 'Berapa suhu kota A dikurangi suhu kota B?',
      tafsir: `Hasil ${fmt(r)} berarti kota A ${banding(r, '°C lebih hangat dari kota B', '°C lebih dingin dari kota B', 'sama hangatnya dengan kota B')}.`,
    }),
    '×': (a, b, r) => ({
      cerita: `Di ruang pendingin, suhu ${arah(b)} ${Math.abs(b)}°C setiap jam. Ini terjadi selama ${a} jam.`,
      pertanyaan: 'Berapa total perubahan suhunya?',
      tafsir: `${fmt(r)}°C berarti suhu ${arah(r)} ${Math.abs(r)}°C dari semula.`,
    }),
    ':': (a, b, r) => ({
      cerita: `Selama ${b} jam, suhu ${arah(a)} total ${Math.abs(a)}°C. Perubahannya sama setiap jam.`,
      pertanyaan: 'Berapa perubahan suhu setiap jam?',
      tafsir: `${fmt(r)}°C berarti setiap jam suhu ${arah(r)} ${Math.abs(r)}°C.`,
    }),
  },
  laut: {
    '+': (a, b, r) => ({
      cerita: `Robot selam berada di posisi ${fmt(a)} m dari permukaan laut. Lalu robot ${arah(b)} ${Math.abs(b)} m. Negatif berarti di bawah permukaan laut.`,
      pertanyaan: 'Di posisi berapa meter robot sekarang?',
      tafsir: `${fmt(r)} m berarti ${posisiLaut(r)}.`,
    }),
    '−': (a, b, r) => ({
      cerita: `Ikan A di posisi ${fmt(a)} m. Ikan B di posisi ${fmt(b)} m. Negatif berarti di bawah permukaan laut.`,
      pertanyaan: 'Berapa posisi ikan A dikurangi posisi ikan B?',
      tafsir: `Hasil ${fmt(r)} berarti ikan A ${banding(r, 'm lebih tinggi dari ikan B', 'm lebih dalam dari ikan B', 'sejajar dengan ikan B')}.`,
    }),
    '×': (a, b, r) => ({
      cerita: `Robot selam ${arah(b)} ${Math.abs(b)} m setiap menit. Robot bergerak selama ${a} menit.`,
      pertanyaan: 'Berapa total perubahan posisi robot?',
      tafsir: `${fmt(r)} m berarti robot ${arah(r)} ${Math.abs(r)} m dari posisi awal.`,
    }),
    ':': (a, b, r) => ({
      cerita: `Dalam ${b} menit, robot selam ${arah(a)} total ${Math.abs(a)} m. Geraknya sama setiap menit.`,
      pertanyaan: 'Berapa perubahan posisi robot setiap menit?',
      tafsir: `${fmt(r)} m berarti setiap menit robot ${arah(r)} ${Math.abs(r)} m.`,
    }),
  },
  lift: {
    '+': (a, b, r) => ({
      cerita: `Kamu di lantai ${fmt(a)} sebuah gedung. Lift membawamu ${arah(b)} ${Math.abs(b)} lantai. Lantai 0 adalah lantai dasar.`,
      pertanyaan: 'Di lantai berapa kamu sekarang?',
      tafsir: `Lantai ${fmt(r)} berarti ${r < 0 ? `${-r} lantai di bawah lantai dasar` : r > 0 ? `${r} lantai di atas lantai dasar` : 'lantai dasar'}.`,
    }),
    '−': (a, b, r) => ({
      cerita: `Dina di lantai ${fmt(a)}. Raka di lantai ${fmt(b)}. Lantai negatif ada di bawah tanah.`,
      pertanyaan: 'Berapa lantai Dina dikurangi lantai Raka?',
      tafsir: `Hasil ${fmt(r)} berarti Dina ${banding(r, 'lantai di atas Raka', 'lantai di bawah Raka', 'satu lantai dengan Raka')}.`,
    }),
    '×': (a, b, r) => ({
      cerita: `Setiap kali jalan, lift ${arah(b)} ${Math.abs(b)} lantai. Lift jalan ${a} kali.`,
      pertanyaan: 'Berapa total perubahan lantainya?',
      tafsir: `${fmt(r)} berarti lift ${arah(r)} ${Math.abs(r)} lantai dari awal.`,
    }),
    ':': (a, b, r) => ({
      cerita: `Lift ${arah(a)} total ${Math.abs(a)} lantai. Lift jalan ${b} kali dengan jarak sama.`,
      pertanyaan: 'Berapa perubahan lantai setiap kali jalan?',
      tafsir: `${fmt(r)} berarti setiap kali jalan, lift ${arah(r)} ${Math.abs(r)} lantai.`,
    }),
  },
  game: {
    '+': (a, b, r) => ({
      cerita: `Skormu di game ${fmt(a)} poin. Lalu kamu ${arah(b, 'mendapat', 'kehilangan')} ${Math.abs(b)} poin.`,
      pertanyaan: 'Berapa skormu sekarang?',
      tafsir: `Skormu sekarang ${fmt(r)} poin${r < 0 ? `, yaitu ${-r} poin di bawah nol` : ''}.`,
    }),
    '−': (a, b, r) => ({
      cerita: `Skor tim Merah ${fmt(a)} poin. Skor tim Biru ${fmt(b)} poin.`,
      pertanyaan: 'Berapa skor Merah dikurangi skor Biru?',
      tafsir: `Hasil ${fmt(r)} berarti tim Merah ${banding(r, 'poin unggul dari Biru', 'poin tertinggal dari Biru', 'seri dengan Biru')}.`,
    }),
    '×': (a, b, r) => ({
      cerita: `Setiap ronde kamu ${arah(b, 'mendapat', 'kehilangan')} ${Math.abs(b)} poin. Kamu bermain ${a} ronde.`,
      pertanyaan: 'Berapa total perubahan skormu?',
      tafsir: `${fmt(r)} poin berarti skormu ${arah(r, 'bertambah', 'berkurang')} ${Math.abs(r)} poin.`,
    }),
    ':': (a, b, r) => ({
      cerita: `Setelah ${b} ronde, skormu ${arah(a, 'bertambah', 'berkurang')} total ${Math.abs(a)} poin. Perubahannya sama tiap ronde.`,
      pertanyaan: 'Berapa perubahan skor setiap ronde?',
      tafsir: `${fmt(r)} poin berarti tiap ronde skormu ${arah(r, 'bertambah', 'berkurang')} ${Math.abs(r)} poin.`,
    }),
  },
};

/** Untung/rugi dalam ribu rupiah. */
const untungRugi = (v) => (v > 0 ? `untung ${v} ribu rupiah` : v < 0 ? `rugi ${-v} ribu rupiah` : 'untung 0 rupiah');
/** Posisi terhadap pos istirahat pendakian (0 m). */
const posisiPos = (v) => (v > 0 ? `${v} m di atas pos istirahat` : v < 0 ? `${-v} m di bawah pos istirahat` : 'tepat di pos istirahat (0 m)');

/** Versi cerita kedua untuk tema lama, dan cerita untuk tema baru. */
const BAWAAN_2 = {
  suhu: {
    '+': (a, b, r) => ({
      cerita: `Es krim di freezer bersuhu ${fmt(a)}°C. Setelah dikeluarkan, suhunya ${arah(b)} ${Math.abs(b)}°C.`,
      pertanyaan: 'Berapa suhu es krim sekarang?',
      tafsir: `Suhu es krim ${fmt(r)}°C${r < 0 ? `, yaitu ${-r}°C di bawah nol` : ''}.`,
    }),
    '−': (a, b, r) => ({
      cerita: `Suhu siang hari di puncak gunung ${fmt(a)}°C. Suhu malam harinya ${fmt(b)}°C.`,
      pertanyaan: 'Berapa suhu siang dikurangi suhu malam?',
      tafsir: `Hasil ${fmt(r)} berarti siang ${banding(r, '°C lebih hangat dari malam', '°C lebih dingin dari malam', 'sama hangatnya dengan malam')}.`,
    }),
    '×': (a, b, r) => ({
      cerita: `Malam di puncak gunung, suhu ${arah(b)} ${Math.abs(b)}°C setiap jam. Ini berlangsung ${a} jam.`,
      pertanyaan: 'Berapa total perubahan suhu malam itu?',
      tafsir: `${fmt(r)}°C berarti suhu ${arah(r)} ${Math.abs(r)}°C dari semula.`,
    }),
    ':': (a, b, r) => ({
      cerita: `Termometer mencatat suhu ${arah(a)} total ${Math.abs(a)}°C dalam ${b} jam. Perubahan tiap jam sama.`,
      pertanyaan: 'Berapa perubahan suhu tiap jam?',
      tafsir: `${fmt(r)}°C berarti tiap jam suhu ${arah(r)} ${Math.abs(r)}°C.`,
    }),
  },
  laut: {
    '+': (a, b, r) => ({
      cerita: `Lumba-lumba berada di posisi ${fmt(a)} m. Lalu ia ${arah(b, 'naik', 'menyelam turun')} ${Math.abs(b)} m. Negatif berarti di bawah permukaan laut.`,
      pertanyaan: 'Di posisi berapa meter lumba-lumba sekarang?',
      tafsir: `${fmt(r)} m berarti ${posisiLaut(r)}.`,
    }),
    '−': (a, b, r) => ({
      cerita: `Kapal selam A di posisi ${fmt(a)} m. Kapal selam B di posisi ${fmt(b)} m. Negatif berarti di bawah permukaan laut.`,
      pertanyaan: 'Berapa posisi kapal A dikurangi posisi kapal B?',
      tafsir: `Hasil ${fmt(r)} berarti kapal A ${banding(r, 'm lebih tinggi dari kapal B', 'm lebih dalam dari kapal B', 'sejajar dengan kapal B')}.`,
    }),
    '×': (a, b, r) => ({
      cerita: `Setiap tahap, penyelam ${arah(b)} ${Math.abs(b)} m. Ia melakukan ${a} tahap.`,
      pertanyaan: 'Berapa total perubahan posisi penyelam?',
      tafsir: `${fmt(r)} m berarti penyelam ${arah(r)} ${Math.abs(r)} m dari posisi awal.`,
    }),
    ':': (a, b, r) => ({
      cerita: `Penyelam ${arah(a)} total ${Math.abs(a)} m dalam ${b} tahap. Setiap tahap jaraknya sama.`,
      pertanyaan: 'Berapa perubahan posisi setiap tahap?',
      tafsir: `${fmt(r)} m berarti tiap tahap penyelam ${arah(r)} ${Math.abs(r)} m.`,
    }),
  },
  lift: {
    '+': (a, b, r) => ({
      cerita: `Mobil Ayah diparkir di lantai ${fmt(a)} mal. Ayah ${arah(b)} ${Math.abs(b)} lantai dengan lift. Lantai negatif ada di bawah tanah.`,
      pertanyaan: 'Di lantai berapa Ayah sekarang?',
      tafsir: `Lantai ${fmt(r)} berarti ${r < 0 ? `${-r} lantai di bawah lantai dasar` : r > 0 ? `${r} lantai di atas lantai dasar` : 'lantai dasar'}.`,
    }),
    '−': (a, b, r) => ({
      cerita: `Toko buku ada di lantai ${fmt(a)}. Tempat parkir ada di lantai ${fmt(b)}. Lantai negatif ada di bawah tanah.`,
      pertanyaan: 'Berapa lantai toko buku dikurangi lantai parkir?',
      tafsir: `Hasil ${fmt(r)} berarti toko buku ${banding(r, 'lantai di atas tempat parkir', 'lantai di bawah tempat parkir', 'satu lantai dengan tempat parkir')}.`,
    }),
    '×': (a, b, r) => ({
      cerita: `Kamu naik eskalator ${a} kali. Setiap kali, kamu ${arah(b)} ${Math.abs(b)} lantai.`,
      pertanyaan: 'Berapa total perubahan lantaimu?',
      tafsir: `${fmt(r)} berarti kamu ${arah(r)} ${Math.abs(r)} lantai dari awal.`,
    }),
    ':': (a, b, r) => ({
      cerita: `Petugas ${arah(a)} total ${Math.abs(a)} lantai dalam ${b} perjalanan. Setiap perjalanan sama jauhnya.`,
      pertanyaan: 'Berapa perubahan lantai setiap perjalanan?',
      tafsir: `${fmt(r)} berarti tiap perjalanan petugas ${arah(r)} ${Math.abs(r)} lantai.`,
    }),
  },
  game: {
    '+': (a, b, r) => ({
      cerita: `Skormu ${fmt(a)} poin. Lalu kamu ${b > 0 ? `mengambil bintang bernilai ${b} poin` : `terkena jebakan yang mengurangi ${-b} poin`}.`,
      pertanyaan: 'Berapa skormu sekarang?',
      tafsir: `Skormu sekarang ${fmt(r)} poin${r < 0 ? `, yaitu ${-r} poin di bawah nol` : ''}.`,
    }),
    '−': (a, b, r) => ({
      cerita: `Skor Andi di game ${fmt(a)} poin. Skor Sinta ${fmt(b)} poin.`,
      pertanyaan: 'Berapa skor Andi dikurangi skor Sinta?',
      tafsir: `Hasil ${fmt(r)} berarti Andi ${banding(r, 'poin di atas Sinta', 'poin di bawah Sinta', 'seri dengan Sinta')}.`,
    }),
    '×': (a, b, r) => ({
      cerita: b > 0 ? `Kamu mengambil ${a} bintang. Tiap bintang bernilai ${b} poin.` : `Kamu terkena ${a} jebakan. Tiap jebakan mengurangi ${-b} poin.`,
      pertanyaan: 'Berapa total perubahan skormu?',
      tafsir: `${fmt(r)} poin berarti skormu ${arah(r, 'bertambah', 'berkurang')} ${Math.abs(r)} poin.`,
    }),
    ':': (a, b, r) => ({
      cerita: a > 0 ? `Kamu mengambil ${b} bintang yang sama. Skormu bertambah total ${a} poin.` : `Kamu terkena ${b} jebakan yang sama. Skormu berkurang total ${-a} poin.`,
      pertanyaan: a > 0 ? 'Berapa perubahan skor dari satu bintang?' : 'Berapa perubahan skor dari satu jebakan?',
      tafsir: `${fmt(r)} poin berarti satu ${a > 0 ? 'bintang' : 'jebakan'} membuat skor ${arah(r, 'bertambah', 'berkurang')} ${Math.abs(r)} poin.`,
    }),
  },
  kuis: {
    '+': (a, b, r) => ({
      cerita: `Dalam lomba cerdas cermat, skor timmu ${fmt(a)}. Di babak rebutan, skormu ${arah(b, 'bertambah', 'berkurang')} ${Math.abs(b)}.`,
      pertanyaan: 'Berapa skor timmu sekarang?',
      tafsir: `Skor timmu ${fmt(r)}${r < 0 ? `, yaitu ${-r} di bawah nol` : ''}.`,
    }),
    '−': (a, b, r) => ({
      cerita: `Dalam lomba cerdas cermat, skor tim Melati ${fmt(a)}. Skor tim Mawar ${fmt(b)}.`,
      pertanyaan: 'Berapa skor Melati dikurangi skor Mawar?',
      tafsir: `Hasil ${fmt(r)} berarti Melati ${banding(r, 'poin unggul dari Mawar', 'poin tertinggal dari Mawar', 'seri dengan Mawar')}.`,
    }),
    '×': (a, b, r) => ({
      cerita: b > 0 ? `Setiap jawaban benar bernilai ${b}. Timmu menjawab benar ${a} kali.` : `Setiap jawaban salah bernilai ${fmt(b)}. Timmu menjawab salah ${a} kali.`,
      pertanyaan: 'Berapa total perubahan skor timmu?',
      tafsir: `${fmt(r)} berarti skor timmu ${arah(r, 'bertambah', 'berkurang')} ${Math.abs(r)} poin.`,
    }),
    ':': (a, b, r) => ({
      cerita: `Timmu menjawab ${b} soal dan semuanya ${a > 0 ? 'benar' : 'salah'}. Skormu ${arah(a, 'bertambah', 'berkurang')} total ${Math.abs(a)}. Nilai tiap soal sama.`,
      pertanyaan: 'Berapa nilai untuk setiap soal?',
      tafsir: `${fmt(r)} berarti setiap soal membuat skor ${arah(r, 'bertambah', 'berkurang')} ${Math.abs(r)} poin.`,
    }),
  },
  warung: {
    '+': (a, b, r) => ({
      cerita: `Minggu lalu, warung kelasmu ${untungRugi(a)}. Minggu ini, warung ${untungRugi(b)}. Untung ditulis positif, rugi negatif.`,
      pertanyaan: 'Berapa hasil dua minggu itu (dalam ribu rupiah)?',
      tafsir: `${fmt(r)} berarti warung ${r === 0 ? 'tidak untung dan tidak rugi' : untungRugi(r)}.`,
    }),
    '−': (a, b, r) => ({
      cerita: `Minggu ini warung kelasmu ${untungRugi(a)}. Minggu lalu ${untungRugi(b)}. Untung ditulis positif, rugi negatif.`,
      pertanyaan: 'Berapa hasil minggu ini dikurangi minggu lalu (ribu rupiah)?',
      tafsir: `Hasil ${fmt(r)} berarti minggu ini ${banding(r, 'ribu rupiah lebih baik', 'ribu rupiah lebih buruk', 'sama dengan minggu lalu')}.`,
    }),
    '×': (a, b, r) => ({
      cerita: `Setiap hari warung kelasmu ${untungRugi(b)}. Ini terjadi selama ${a} hari.`,
      pertanyaan: 'Berapa total untung atau ruginya (dalam ribu rupiah)?',
      tafsir: `${fmt(r)} berarti warung ${untungRugi(r)} selama ${a} hari.`,
    }),
    ':': (a, b, r) => ({
      cerita: `Selama ${b} hari, warung kelasmu ${untungRugi(a)}. Hasilnya sama setiap hari.`,
      pertanyaan: 'Berapa untung atau rugi setiap hari (ribu rupiah)?',
      tafsir: `${fmt(r)} berarti setiap hari warung ${untungRugi(r)}.`,
    }),
  },
  pendaki: {
    '+': (a, b, r) => ({
      cerita: `Pendaki berada ${posisiPos(a)}. Lalu ia ${arah(b)} ${Math.abs(b)} m. Di bawah pos ditulis negatif.`,
      pertanyaan: 'Di posisi berapa meter pendaki sekarang?',
      tafsir: `${fmt(r)} m berarti pendaki ${r === 0 ? 'tepat di pos istirahat' : `berada ${posisiPos(r)}`}.`,
    }),
    '−': (a, b, r) => ({
      cerita: `Dina di posisi ${fmt(a)} m. Raka di posisi ${fmt(b)} m. Posisi diukur dari pos istirahat; negatif berarti di bawah pos.`,
      pertanyaan: 'Berapa posisi Dina dikurangi posisi Raka?',
      tafsir: `Hasil ${fmt(r)} berarti Dina ${banding(r, 'm lebih tinggi dari Raka', 'm lebih rendah dari Raka', 'sejajar dengan Raka')}.`,
    }),
    '×': (a, b, r) => ({
      cerita: `Setiap jam, pendaki ${arah(b)} ${Math.abs(b)} m. Ia berjalan selama ${a} jam.`,
      pertanyaan: 'Berapa total perubahan ketinggiannya?',
      tafsir: `${fmt(r)} m berarti pendaki ${arah(r)} ${Math.abs(r)} m dari posisi awal.`,
    }),
    ':': (a, b, r) => ({
      cerita: `Dalam ${b} jam, pendaki ${arah(a)} total ${Math.abs(a)} m. Setiap jam jaraknya sama.`,
      pertanyaan: 'Berapa perubahan ketinggian setiap jam?',
      tafsir: `${fmt(r)} m berarti setiap jam pendaki ${arah(r)} ${Math.abs(r)} m.`,
    }),
  },
};

/**
 * Semua versi cerita bawaan: BAWAAN[tema][operasi] = daftar fungsi (a, b, r) → naskah.
 * Fungsi dipanggil saat dibutuhkan, jadi aman merujuk helper yang didefinisikan di bawah.
 */
export const BAWAAN = Object.fromEntries(
  TEMA.map(({ id }) => [
    id,
    Object.fromEntries(['+', '−', '×', ':'].map((op) => [op, [BAWAAN_1[id]?.[op], BAWAAN_2[id]?.[op]].filter(Boolean)])),
  ]),
);

function posisiLaut(v) {
  if (v < 0) return `${-v} m di bawah permukaan laut`;
  if (v > 0) return `${v} m di atas permukaan laut`;
  return 'tepat di permukaan laut';
}

/**
 * @param {Tema} tema
 * @param {SoalCerita} soal
 * @returns {NaskahCerita}
 */
export function ceritaBawaan(tema, soal) {
  const versi = BAWAAN[tema][soal.operasi];
  const buat = versi[acak(0, versi.length - 1)];
  return { ...buat(soal.a, soal.b, soal.jawaban), sumber: 'bawaan' };
}

const angkaDalam = (teks) => (teks.match(/\d+/g) || []).map(Number);

/**
 * Memeriksa balasan AI: semua bilangan soal muncul di cerita, jawaban tidak bocor,
 * dan tafsir memuat jawaban. Bila tidak lolos, cerita AI tidak dipakai.
 * @param {{cerita:string, pertanyaan:string, tafsir:string}} naskah
 * @param {SoalCerita} soal
 */
export function ceritaAiLayak(naskah, soal) {
  if (!naskah || typeof naskah.cerita !== 'string' || typeof naskah.pertanyaan !== 'string' || typeof naskah.tafsir !== 'string') return false;
  if (naskah.cerita.split(/\s+/).length > 45) return false;
  const diCerita = angkaDalam(naskah.cerita);
  if (!diCerita.includes(Math.abs(soal.a)) || !diCerita.includes(Math.abs(soal.b))) return false;
  const r = Math.abs(soal.jawaban);
  const bilanganSoal = [Math.abs(soal.a), Math.abs(soal.b)];
  if (!bilanganSoal.includes(r) && angkaDalam(`${naskah.cerita} ${naskah.pertanyaan}`).includes(r)) return false;
  return angkaDalam(naskah.tafsir).includes(r);
}

/**
 * Meminta cerita ke AI (lewat backend). Selalu berhasil: bila AI tidak tersedia,
 * mengembalikan cerita bawaan.
 * @param {Tema} tema
 * @param {SoalCerita} soal
 * @returns {Promise<NaskahCerita>}
 */
export async function ambilCerita(tema, soal) {
  const profil = await ambilProfil();
  const online = typeof navigator === 'undefined' || navigator.onLine !== false;
  if (!profil?.tokenPerangkat || !online) return ceritaBawaan(tema, soal);

  const kendali = new AbortController();
  const batas = setTimeout(() => kendali.abort(), 15_000);
  try {
    const hasil = await panggil('/api/ai/cerita', {
      data: { tema, operasi: soal.operasi, a: soal.a, b: soal.b, jawaban: soal.jawaban },
      tokenPerangkat: profil.tokenPerangkat,
      signal: kendali.signal,
    });
    if (ceritaAiLayak(hasil, soal)) return { ...hasil, sumber: 'ai' };
  } catch {
    /* server/AI tidak tersedia → cerita bawaan */
  } finally {
    clearTimeout(batas);
  }
  return ceritaBawaan(tema, soal);
}
