import { useEffect, useState } from 'react';
import { Kepala, Umpan, Bintang } from '../components/ui.jsx';
import HewanLaut from '../components/HewanLaut.jsx';
import { SKIN, gantiSkin, useSkin } from '../lib/skin.js';
import { GARIS_FINIS, buatSoalBalap, langkahLawan, langkahPemain, peringkat, pilihLawan } from '../lib/gameLaut.js';
import { hentikanMusik, mulaiMusik } from '../lib/musik.js';
import { ambilPengaturan, catatKejadian, simpanPengaturan } from '../lib/db.js';
import { bunyikan } from '../lib/suara.js';
import { fmt } from '../lib/math/format.js';
import { useKonteksTanya } from '../lib/tanya.js';

/** Pilih hewan laut (skin pemain). */
function PilihSkin({ pilih }) {
  const aktif = useSkin();
  return (
    <div className="tumpuk">
      <p style={{ margin: 0 }}>Pilih hewan laut jagoanmu untuk balapan:</p>
      <div className="grid-skin" role="radiogroup" aria-label="Pilih hewan laut">
        {Object.entries(SKIN).map(([id, s]) => (
          <button key={id} type="button" role="radio" aria-checked={aktif === id} className={`kartu pilih-skin ${aktif === id ? 'dipilih' : ''}`} onClick={() => pilih(/** @type {any} */ (id))}>
            <HewanLaut id={/** @type {any} */ (id)} ukuran={56} />
            <span>{s.nama}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Lintasan balap bawah laut: 3 jalur, garis finis di kanan. */
function Lintasan({ pembalap }) {
  const KIRI = 34;
  const FINIS = 300;
  const x = (p) => 6 + (Math.min(p, GARIS_FINIS) / GARIS_FINIS) * (FINIS - 6 - 46);
  const TINGGI = 62;
  return (
    <svg viewBox={`0 0 340 ${TINGGI * pembalap.length + 12}`} className="lintasan-balap" role="img" aria-label={pembalap.map((p) => `${p.nama} ${p.langkah} dari ${GARIS_FINIS} langkah`).join(', ')}>
      <rect x="0" y="0" width="340" height={TINGGI * pembalap.length + 12} className="lb-air" />
      {pembalap.map((p, i) => {
        const y = 6 + i * TINGGI;
        return (
          <g key={p.id}>
            <rect x="4" y={y} width="332" height={TINGGI - 4} rx="10" className={`lb-jalur ${p.pemain ? 'pemain' : ''}`} />
            {Array.from({ length: GARIS_FINIS - 1 }, (_, k) => (
              <line key={k} x1={KIRI + ((k + 1) * (FINIS - KIRI)) / GARIS_FINIS} x2={KIRI + ((k + 1) * (FINIS - KIRI)) / GARIS_FINIS} y1={y + 8} y2={y + TINGGI - 12} className="lb-garis" />
            ))}
            <text x={FINIS - 8} y={y + TINGGI - 12} textAnchor="end" className="lb-nama">
              {p.pemain ? `Kamu (${p.nama})` : p.nama}
            </text>
            <g className="lb-pembalap" style={{ transform: `translate(${x(p.langkah)}px, ${y + 6}px)` }}>
              <HewanLaut id={p.id} ukuran={46} hadapKanan />
            </g>
          </g>
        );
      })}
      <rect x={FINIS} y="2" width="10" height={TINGGI * pembalap.length + 8} className="lb-finis" />
      <text x={FINIS + 5} y={TINGGI * pembalap.length + 8} textAnchor="middle" className="lb-bendera">
        🏁
      </text>
    </svg>
  );
}

export default function GameLaut() {
  const skin = useSkin();
  const [layar, setLayar] = useState(/** @type {'skin'|'main'|'akhir'} */ ('skin'));
  const [musik, setMusik] = useState(true);
  const [soal, setSoal] = useState(() => buatSoalBalap());
  const [pilih, setPilih] = useState(/** @type {number|null} */ (null));
  const [langkah, setLangkah] = useState(0);
  const [lawan, setLawan] = useState([0, 0]);
  const [beruntun, setBeruntun] = useState(0);
  const [benar, setBenar] = useState(0);
  const [ronde, setRonde] = useState(1);
  const [turbo, setTurbo] = useState(false);

  useEffect(() => {
    ambilPengaturan().then((a) => setMusik(a.musikGame !== false));
    return () => hentikanMusik();
  }, []);

  useKonteksTanya(layar === 'main' && pilih === null ? `Game Laut (balapan). Soal: ${soal.ekspresi} = ? Posisi awal ${fmt(soal.posisi)} m di laut (beri petunjuk, bukan jawaban).` : 'Game Laut: balapan hewan laut sambil berhitung bilangan bulat.', 1);

  const ubahMusik = async () => {
    const baru = !musik;
    setMusik(baru);
    if (baru && layar === 'main') mulaiMusik();
    else hentikanMusik();
    await simpanPengaturan({ musikGame: baru });
  };

  const mulai = () => {
    setSoal(buatSoalBalap());
    setPilih(null);
    setLangkah(0);
    setLawan([0, 0]);
    setBeruntun(0);
    setBenar(0);
    setRonde(1);
    setTurbo(false);
    setLayar('main');
    if (musik) mulaiMusik();
  };

  const jawab = (v) => {
    if (pilih !== null) return;
    setPilih(v);
    const ok = v === soal.jawaban;
    bunyikan(ok ? 'benar' : 'salah');
    const runtun = ok ? beruntun + 1 : 0;
    const maju = langkahPemain(ok, runtun);
    setBeruntun(runtun);
    setTurbo(maju === 2);
    if (ok) setBenar((b) => b + 1);
    setLangkah((l) => l + maju);
    const gerak = langkahLawan();
    setLawan((ls) => ls.map((l, i) => l + gerak[i]));
  };

  const selesai = langkah >= GARIS_FINIS || lawan.some((l) => l >= GARIS_FINIS);

  const lanjut = () => {
    if (selesai) {
      catatKejadian('game_laut', { skin, benar, ronde, peringkat: peringkat(langkah, lawan) });
      hentikanMusik();
      setLayar('akhir');
      return;
    }
    setSoal(buatSoalBalap());
    setPilih(null);
    setTurbo(false);
    setRonde((r) => r + 1);
  };

  const tombolMusik = (
    <button type="button" className="tombol tipis tombol-musik" onClick={ubahMusik} aria-pressed={musik} aria-label={musik ? 'Matikan musik' : 'Nyalakan musik'}>
      {musik ? '🎵' : '🔇'}
    </button>
  );

  if (layar === 'skin' || !skin) {
    return (
      <main className="halaman">
        <Kepala judul="🏁 Balap Laut" kanan={tombolMusik} />
        <PilihSkin pilih={gantiSkin} />
        <p className="kecil muted">Jawab benar untuk melaju. 3 benar beruntun = turbo 🚀 maju 2 langkah!</p>
        <button className="tombol utama penuh" disabled={!skin} onClick={mulai}>
          {skin ? `Mulai balapan bersama ${SKIN[skin].nama} →` : 'Pilih hewan dulu'}
        </button>
      </main>
    );
  }

  const namaLawan = pilihLawan(skin, Object.keys(SKIN));
  const pembalap = [
    { id: skin, nama: SKIN[skin].nama, langkah, pemain: true },
    ...namaLawan.map((id, i) => ({ id, nama: SKIN[id].nama, langkah: lawan[i], pemain: false })),
  ];

  if (layar === 'akhir') {
    const juara = peringkat(langkah, lawan);
    return (
      <main className="halaman">
        <Kepala judul="🏁 Balap Laut" kanan={tombolMusik} />
        <div className="kartu tumpuk" style={{ textAlign: 'center', alignItems: 'center' }}>
          <HewanLaut id={skin} ukuran={96} className="hl-senang" />
          <h2 style={{ margin: 0 }}>{juara === 1 ? '🏆 Kamu juara 1!' : `Kamu juara ${juara}. Ayo coba lagi!`}</h2>
          <Bintang n={/** @type {any} */ (4 - juara)} />
          <p style={{ margin: 0 }}>
            Benar <strong>{benar}</strong> dari {ronde} soal.
          </p>
        </div>
        <Lintasan pembalap={pembalap} />
        <div className="tumpuk" style={{ marginTop: 16 }}>
          <button className="tombol utama penuh" onClick={mulai}>
            Balapan lagi
          </button>
          <button className="tombol tipis penuh" onClick={() => setLayar('skin')}>
            Ganti hewan
          </button>
        </div>
      </main>
    );
  }

  const sudah = pilih !== null;
  const tepat = pilih === soal.jawaban;
  return (
    <main className="halaman">
      <Kepala judul="🏁 Balap Laut" kanan={tombolMusik} />
      <div className="baris ujung kecil" style={{ marginBottom: 8 }}>
        <span>Soal {ronde}</span>
        <span>{beruntun >= 2 ? `🔥 ${beruntun} benar beruntun` : `Finis: ${GARIS_FINIS} langkah`}</span>
      </div>
      <Lintasan pembalap={pembalap} />
      <div className="kartu tumpuk" style={{ marginTop: 12 }}>
        <p className="kecil muted" style={{ margin: 0 }}>
          Positif = naik ⬆️, negatif = turun ⬇️. Hitung posisi barunya:
        </p>
        <p className="soal-game">{soal.ekspresi} = ?</p>
        <div className="grid-pilihan">
          {soal.pilihan.map((v) => (
            <button key={v} type="button" className={`pilihan ${sudah && v === soal.jawaban ? 'benar' : sudah && v === pilih ? 'salah' : ''}`} disabled={sudah} onClick={() => jawab(v)}>
              {fmt(v)}
            </button>
          ))}
        </div>
        {sudah && (
          <Umpan semangat jenis={tepat ? 'benar' : 'salah'} judul={tepat ? (turbo ? 'Tepat! Turbo 🚀 maju 2 langkah!' : 'Tepat! Maju 1 langkah.') : `Belum tepat. Jawabannya ${fmt(soal.jawaban)}.`}>
            {soal.makna}
          </Umpan>
        )}
        {sudah && (
          <button className="tombol utama penuh" onClick={lanjut}>
            {selesai ? 'Lihat hasil balapan →' : 'Soal berikutnya →'}
          </button>
        )}
      </div>
    </main>
  );
}
