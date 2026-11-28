import { useState } from 'react';
import { Kepala, Pemandu, Umpan } from '../components/ui.jsx';
import InputJawaban from '../components/InputJawaban.jsx';
import GarisBilangan from '../components/GarisBilangan.jsx';
import TemanBelajar from '../components/TemanBelajar.jsx';
import GambarKonteks from '../components/GambarKonteks.jsx';
import { bacaAngka, fmt } from '../lib/math/format.js';
import { catatKejadian } from '../lib/db.js';
import { LEVEL, TEMA, ambilCerita, buatSoal } from '../lib/cerita.js';
import { NavBawah } from './Beranda.jsx';
import { bunyikan } from '../lib/suara.js';
import { useKonteksTanya } from '../lib/tanya.js';
import { MAKS_SOAL as MAKS_CERITA } from '../lib/batasSoal.js';

/**
 * Gerakan garis bilangan untuk soal (dipakai sebagai petunjuk), atau null bila
 * tidak cocok divisualisasikan (pembagian, atau bilangan terlalu besar).
 * @param {import('../lib/cerita.js').SoalCerita} s
 */
function gerakan(s) {
  let g = null;
  if (s.operasi === '+') g = { mulai: s.a, langkah: [s.b] };
  else if (s.operasi === '−') g = { mulai: s.a, langkah: [-s.b] };
  else if (s.operasi === '×') g = { mulai: 0, langkah: Array(s.a).fill(s.b) };
  if (!g) return null;
  const ujung = [g.mulai, s.jawaban];
  return ujung.every((v) => Math.abs(v) <= 30) ? g : null;
}

/** Warna tiap tema (token --mN di styles.css). */
const WARNA_TEMA = { suhu: 2, laut: 3, lift: 1, game: 0, kuis: 5, warung: 4, pendaki: 7, acak: 6 };
const PUJIAN = ['Hebat, tepat sekali!', 'Keren! Kamu berhasil.', 'Mantap, jawabanmu benar!', 'Luar biasa!'];
const pilihAcak = (daftar) => daftar[Math.floor(Math.random() * daftar.length)];
const warnaTema = (id) => ({ '--warna': `var(--m${WARNA_TEMA[id]})`, '--warna-soft': `var(--m${WARNA_TEMA[id]}-soft)` });

/** Bintang dari usaha: benar langsung 3, benar setelah petunjuk 2, kunci dibuka 0. */
function BintangBesar({ n }) {
  return (
    <div className="bintang-besar" aria-label={`${n} dari 3 bintang`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? '' : 'kosong'} aria-hidden="true">
          ★
        </span>
      ))}
    </div>
  );
}

/**
 * Petualangan Cerita: siswa memilih tema, lalu memecahkan soal cerita bilangan bulat.
 * Cerita ditulis AI (bila tersedia) atau diambil dari cerita bawaan;
 * jawaban selalu dihitung & diperiksa oleh mesin matematika.
 */
export default function Cerita() {
  const [pilihan, setPilihan] = useState(null); // id tema atau 'acak'
  const [tema, setTema] = useState(null); // tema cerita yang sedang tampil
  const [pujian, setPujian] = useState(PUJIAN[0]);
  const [level, setLevel] = useState('tambahKurang');
  const [soal, setSoal] = useState(null);
  const [naskah, setNaskah] = useState(null);
  const [memuat, setMemuat] = useState(false);
  const [jawab, setJawab] = useState('');
  const [salah, setSalah] = useState(0);
  const [lihatModel, setLihatModel] = useState(false);
  const [lihatGaris, setLihatGaris] = useState(false);
  const [selesai, setSelesai] = useState(null); // 'benar' | 'kunci'
  const [galat, setGalat] = useState('');
  const [terpecahkan, setTerpecahkan] = useState(0);
  const [bintangSesi, setBintangSesi] = useState(0);
  const [nomor, setNomor] = useState(0); // cerita ke- dalam sesi ini (maks. MAKS_CERITA)
  const [akhir, setAkhir] = useState(false);
  useKonteksTanya(
    naskah && soal
      ? `Petualangan Cerita. Cerita: ${naskah.cerita} Pertanyaan: ${naskah.pertanyaan} ${
          selesai ? `(Sudah dijawab; jawabannya ${soal.jawaban}.)` : '(Siswa belum selesai menjawab: beri petunjuk, jangan jawaban akhir.)'
        }`
      : 'Petualangan Cerita (memilih tema)',
  );

  const ceritaBaru = async (p = pilihan, l = level) => {
    if (nomor >= MAKS_CERITA) return setAkhir(true);
    setNomor((n) => n + 1);
    const t = p === 'acak' ? pilihAcak(TEMA).id : p;
    const s = buatSoal(l);
    setTema(t);
    setMemuat(true);
    setSoal(s);
    setNaskah(null);
    setJawab('');
    setSalah(0);
    setLihatModel(false);
    setLihatGaris(false);
    setSelesai(null);
    setGalat('');
    setNaskah(await ambilCerita(t, s));
    setMemuat(false);
  };

  const periksa = () => {
    const n = bacaAngka(jawab);
    if (n === null) return setGalat('Tulis jawabanmu sebagai bilangan bulat dulu.');
    setGalat('');
    const benar = n === soal.jawaban;
    bunyikan(benar ? 'benar' : 'salah');
    catatKejadian('cerita', { tema, operasi: soal.operasi, model: soal.model, sumber: naskah.sumber, benar, percobaanKe: salah + 1 });
    if (benar) {
      setPujian(pilihAcak(PUJIAN));
      setSelesai('benar');
      setTerpecahkan((x) => x + 1);
      setBintangSesi((x) => x + (salah === 0 ? 3 : 2));
    } else if (salah === 0) {
      setSalah(1);
    } else {
      setSalah(2);
      setLihatModel(true);
      setSelesai('kunci');
    }
  };


  const sesiBaru = () => {
    setNomor(0);
    setTerpecahkan(0);
    setBintangSesi(0);
    setAkhir(false);
    setPilihan(null);
  };

  if (akhir) {
    return (
      <main className="halaman">
        <Kepala judul="Petualangan Cerita" />
        <div className="kartu tumpuk" style={{ textAlign: 'center', alignItems: 'center' }}>
          <TemanBelajar suasana="senang" ukuran={80} />
          <h2 style={{ margin: 0 }}>Sesi selesai! 🎉</h2>
          <p style={{ margin: 0 }}>
            Kamu memecahkan <strong>{terpecahkan}</strong> dari {MAKS_CERITA} cerita dan mengumpulkan <strong>★ {bintangSesi}</strong>.
          </p>
        </div>
        <button className="tombol utama penuh" style={{ marginTop: 16 }} onClick={sesiBaru}>
          Mulai sesi baru
        </button>
        <NavBawah />
      </main>
    );
  }

  if (!pilihan || !tema) {
    return (
      <main className="halaman">
        <Kepala judul="Petualangan Cerita" />
        <div className="tumpuk">
          <Pemandu>Pilih dunia ceritamu. Aku buatkan soal seru tentang bilangan bulat!</Pemandu>
          <div>
            <h2>Mau latihan apa?</h2>
            <div className="segmen" role="group" aria-label="Jenis operasi">
              {LEVEL.map((l) => (
                <button key={l.id} aria-pressed={level === l.id} onClick={() => setLevel(l.id)}>
                  {l.nama}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2>Pilih tema</h2>
            <div className="kisi-tema">
              {[...TEMA, { id: 'acak', ikon: '🎲', nama: 'Acak' }].map((t) => (
                <button
                  key={t.id}
                  className="ubin-tema"
                  style={warnaTema(t.id)}
                  onClick={() => {
                    setPilihan(t.id);
                    ceritaBaru(t.id, level);
                  }}
                >
                  <span className="ikon-tema" aria-hidden="true">
                    {t.ikon}
                  </span>
                  {t.nama}
                </button>
              ))}
            </div>
          </div>
        </div>
        <NavBawah />
      </main>
    );
  }

  const infoTema = TEMA.find((t) => t.id === tema);
  const garis = soal ? gerakan(soal) : null;
  const bintangSoal = selesai === 'benar' ? (salah === 0 ? 3 : 2) : 0;

  return (
    <main className="halaman" style={warnaTema(tema)}>
      <Kepala
        judul={`${pilihan === 'acak' ? '🎲 ' : ''}${infoTema.ikon} ${infoTema.nama}`}
        kembali={null}
        kanan={
          <>
            <span className="bintang kecil" aria-label={`${bintangSesi} bintang sesi ini`}>
              ★ {bintangSesi}
            </span>
            <button className="tombol tipis" onClick={() => setPilihan(null)}>
              Ganti tema
            </button>
          </>
        }
      />
      {memuat || !naskah ? (
        <div className="tumpuk">
          <Pemandu suasana="mikir">Sebentar, aku sedang menulis ceritamu…</Pemandu>
        </div>
      ) : (
        // key: kartu-kartu muncul ulang (beranimasi) setiap cerita baru.
        <div className="tumpuk" key={soal.model + naskah.cerita}>
          <p className="kecil muted" style={{ margin: 0 }}>
            Cerita {nomor} dari {MAKS_CERITA}
          </p>
          <div className="kartu kartu-cerita">
            <span className="label-sumber">{naskah.sumber === 'ai' ? '✨ Cerita dari AI' : '📖 Cerita bawaan'}</span>
            <p style={{ marginTop: 0 }}>{naskah.cerita}</p>
            <strong>{naskah.pertanyaan}</strong>
            <div style={{ marginTop: 10 }}>
              <GambarKonteks tema={tema} soal={soal} selesai={!!selesai} />
            </div>
            {naskah.sumber === 'ai' && (
              <p className="kecil muted" style={{ marginBottom: 0 }}>
                Jawaban tetap diperiksa oleh aplikasi.
              </p>
            )}
          </div>

          {lihatModel && (
            <div className="kartu">
              <span className="kecil muted">Model matematika</span>
              <div className="ekspresi sedang">
                {soal.model} = {selesai ? fmt(soal.jawaban) : '?'}
              </div>
              {garis && !lihatGaris && (
                <button className="tombol tipis penuh" onClick={() => setLihatGaris(true)}>
                  📏 Lihat di garis bilangan
                </button>
              )}
              {garis && lihatGaris && <GarisBilangan mulai={garis.mulai} langkah={garis.langkah} />}
            </div>
          )}

          {!selesai && (
            <>
              {salah === 1 && (
                <div className="reaksi">
                  <TemanBelajar suasana="mikir" ukuran={56} />
                  <Umpan semangat="teks" jenis="salah" judul="Belum tepat">
                    Coba susun model matematikanya dulu.
                    {!lihatModel && (
                      <div style={{ marginTop: 8 }}>
                        <button className="tombol tipis" onClick={() => setLihatModel(true)}>
                          Lihat model matematika
                        </button>
                      </div>
                    )}
                  </Umpan>
                </div>
              )}
              <p className="kecil muted" style={{ margin: 0 }}>
                Pakai tanda ± bila jawabannya negatif.
              </p>
              <InputJawaban nilai={jawab} ubah={setJawab} kirim={periksa} />
              {galat && <Umpan jenis="info">{galat}</Umpan>}
              <button className="tombol utama penuh" onClick={periksa}>
                Periksa
              </button>
            </>
          )}

          {selesai && <BintangBesar n={bintangSoal} />}
          {selesai === 'benar' && (
            <div className="reaksi">
              <TemanBelajar suasana="senang" ukuran={64} />
              <Umpan jenis="benar" judul={`${pujian} Jawabannya ${fmt(soal.jawaban)}.`}>
                {naskah.tafsir}
              </Umpan>
            </div>
          )}
          {selesai === 'kunci' && (
            <div className="reaksi">
              <TemanBelajar suasana="semangat" ukuran={64} />
              <Umpan jenis="info" judul={`Jawabannya ${fmt(soal.jawaban)}.`}>
                {naskah.tafsir} Ayo coba cerita berikutnya, kamu pasti bisa!
              </Umpan>
            </div>
          )}
          {selesai && (
            <>
              <p className="kecil tengah" style={{ margin: 0 }}>
                Cerita terpecahkan: <strong>{terpecahkan}</strong>
              </p>
              {nomor >= MAKS_CERITA ? (
                <button className="tombol utama penuh" onClick={() => setAkhir(true)}>
                  Lihat hasil sesi →
                </button>
              ) : (
                <button className="tombol utama penuh" onClick={() => ceritaBaru()}>
                  Cerita berikutnya →
                </button>
              )}
            </>
          )}
        </div>
      )}
      <NavBawah />
    </main>
  );
}
