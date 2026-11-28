import { Suspense, lazy, useEffect, useState } from 'react';
import { Kepala, Umpan, Bintang } from '../components/ui.jsx';
import HewanLaut from '../components/HewanLaut.jsx';
import { SKIN, gantiSkin, useSkin } from '../lib/skin.js';
import { GARIS_FINIS, MAKS_SOAL_BALAP, POIN_BENAR, buatSoalBalap, hasilAkhir, langkahLawan, langkahPemain, pilihLawan, poinJawaban } from '../lib/gameLaut.js';
import { LAGU, bipHitung, hentikanMusik, mulaiMusik } from '../lib/musik.js';

// Adegan 3D (three.js) dimuat terpisah hanya saat game dibuka.
const Balap3D = lazy(() => import('../components/Adegan3D.jsx').then((m) => ({ default: m.Balap3D })));
const Pratinjau3D = lazy(() => import('../components/Adegan3D.jsx').then((m) => ({ default: m.Pratinjau3D })));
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

/** Hiasan dasar laut: terumbu karang, rumput laut bergoyang, gelembung naik, sinar matahari. */
function DasarLaut({ lebar, tinggi }) {
  const dasar = tinggi - 26;
  const karang = [
    { x: 30, k: 'k1' },
    { x: 120, k: 'k2' },
    { x: 205, k: 'k3' },
    { x: 270, k: 'k1' },
  ];
  return (
    <g aria-hidden="true">
      {[40, 110, 190, 260].map((x, i) => (
        <path key={`s${x}`} d={`M${x} 0 L${x + 40} 0 L${x + 90} ${tinggi} L${x + 30} ${tinggi} Z`} className="lb-sinar" style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
      <path d={`M0 ${dasar} q 40 -10 85 0 t 85 0 t 85 0 t 85 0 V${tinggi} H0 Z`} className="lb-pasir" />
      {[14, 70, 160, 238, 322].map((x, i) => (
        <path key={`r${x}`} d={`M${x} ${dasar + 6} q -8 -14 0 -26 q 8 -12 0 -26`} className="lb-rumput" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
      {karang.map(({ x, k }) => (
        <g key={`c${x}`} className={`lb-karang ${k}`}>
          <path d={`M${x} ${dasar + 4} v-16 M${x} ${dasar - 4} l-9 -10 M${x} ${dasar - 8} l9 -12 M${x - 9} ${dasar - 14} v-6 M${x + 9} ${dasar - 20} v-5`} />
          <circle cx={x + 18} cy={dasar + 2} r="5" />
          <circle cx={x + 25} cy={dasar + 4} r="3.5" />
        </g>
      ))}
      <ellipse cx={lebar - 70} cy={dasar + 8} rx="9" ry="5" className="lb-kerang" />
      <path d={`M${lebar - 40} ${dasar + 4} l4 8 h8 l-6 5 l3 8 l-9 -5 l-9 5 l3 -8 l-6 -5 h8 z`} className="lb-bintang" />
      {[20, 95, 175, 250, 315].map((x, i) => (
        <circle
          key={`b${x}`}
          cx={x}
          cy={dasar}
          r={2 + (i % 3)}
          className="lb-gelembung"
          style={{
            animationDelay: `${i * 0.9}s`,
            animationDuration: `${4 + (i % 3)}s`,
          }}
        />
      ))}
    </g>
  );
}

/** Poin sementara tiap pembalap. */
function SkorBalap({ pembalap }) {
  return (
    <ul className="skor-balap" aria-label="Poin sementara">
      {pembalap.map((p) => (
        <li key={p.id} className={p.pemain ? 'pemain' : ''}>
          <HewanLaut id={p.id} ukuran={22} hadapKanan />
          <span>{p.pemain ? 'Kamu' : p.nama}</span>
          <strong>{p.poin}</strong>
        </li>
      ))}
    </ul>
  );
}

/** Lintasan 3D bila didukung; lintasan 2D sebagai cadangan. */
function LintasanBalap({ pembalap, pakai3D, gagal }) {
  if (!pakai3D) return <Lintasan pembalap={pembalap} />;
  return (
    <>
      <SkorBalap pembalap={pembalap} />
      <Suspense fallback={<Lintasan pembalap={pembalap} tanpaSkor />}>
        <Balap3D pembalap={pembalap} finis={GARIS_FINIS} onGagal={gagal} />
      </Suspense>
    </>
  );
}

/** Pilihan lagu latar. */
function PilihLagu({ lagu, ubah }) {
  return (
    <div className="pilih-lagu">
      <span className="kecil">🎵 Musik:</span>
      <div className="saran-tanya" role="radiogroup" aria-label="Pilih musik">
        {Object.entries(LAGU).map(([id, l]) => (
          <button key={id} type="button" role="radio" aria-checked={lagu === id} className={`chip ${lagu === id ? 'dipilih' : ''}`} onClick={() => ubah(id)}>
            {l.ikon} {l.nama}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Lintasan balap bawah laut 2D: 3 jalur, garis finis di kanan, poin tiap pembalap. */
function Lintasan({ pembalap, tanpaSkor = false }) {
  const LEBAR = 340;
  const FINIS = 300;
  const TINGGI = 58;
  const ATAS = 8;
  const total = ATAS + TINGGI * pembalap.length + 40;
  const x = (p) => 6 + (Math.min(p, GARIS_FINIS) / GARIS_FINIS) * (FINIS - 6 - 46);
  return (
    <>
      {!tanpaSkor && <SkorBalap pembalap={pembalap} />}
      <svg viewBox={`0 0 ${LEBAR} ${total}`} className="lintasan-balap" role="img" aria-label={pembalap.map((p) => `${p.nama}: ${p.langkah} dari ${GARIS_FINIS} langkah, ${p.poin} poin`).join('; ')}>
        <rect x="0" y="0" width={LEBAR} height={total} className="lb-air" />
        <DasarLaut lebar={LEBAR} tinggi={total} />
        {pembalap.map((p, i) => {
          const y = ATAS + i * TINGGI;
          return (
            <g key={p.id}>
              <rect x="4" y={y} width={LEBAR - 8} height={TINGGI - 6} rx="10" className={`lb-jalur ${p.pemain ? 'pemain' : ''}`} />
              <g
                className="lb-pembalap"
                style={{
                  transform: `translate(${x(p.langkah)}px, ${y + 4}px)`,
                }}
              >
                <g className="lb-renang" style={{ animationDelay: `${i * 0.35}s` }}>
                  <HewanLaut id={p.id} ukuran={44} hadapKanan />
                </g>
              </g>
            </g>
          );
        })}
        <rect x={FINIS} y="2" width="10" height={ATAS + TINGGI * pembalap.length} className="lb-finis" />
        <text x={FINIS + 5} y={ATAS + TINGGI * pembalap.length + 14} textAnchor="middle" className="lb-bendera">
          🏁
        </text>
      </svg>
    </>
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
  const [poin, setPoin] = useState(0);
  const [poinLawan, setPoinLawan] = useState([0, 0]);
  const [dapat, setDapat] = useState(0);
  const [lagu, setLagu] = useState('ceria');
  const [pakai3D, setPakai3D] = useState(true);
  const [hitung, setHitung] = useState(/** @type {number|null} */ (null)); // hitung mundur start: 3,2,1,0 (MULAI)
  const gagal3D = () => setPakai3D(false);

  useEffect(() => {
    ambilPengaturan().then((a) => {
      setMusik(a.musikGame !== false);
      if (LAGU[a.laguGame]) setLagu(a.laguGame);
    });
    return () => hentikanMusik();
  }, []);

  // Hitung mundur start: 3 → 2 → 1 → MULAI!, lalu musik mulai dan soal muncul.
  useEffect(() => {
    if (hitung === null) return undefined;
    const t = setTimeout(
      () => {
        if (hitung > 1) {
          setHitung(hitung - 1);
          if (musik) bipHitung();
        } else if (hitung === 1) {
          setHitung(0);
          if (musik) {
            bipHitung(true);
            mulaiMusik(lagu);
          }
        } else setHitung(null);
      },
      hitung === 0 ? 800 : 900,
    );
    return () => clearTimeout(t);
  }, [hitung]); // eslint-disable-line react-hooks/exhaustive-deps

  const ubahLagu = async (id) => {
    setLagu(id);
    if (musik) mulaiMusik(id);
    await simpanPengaturan({ laguGame: id });
  };

  useKonteksTanya(
    layar === 'main' && pilih === null
      ? `Game Laut (balapan). Soal: ${soal.ekspresi} = ? Posisi awal ${fmt(soal.posisi)} m di laut (beri petunjuk, bukan jawaban).`
      : 'Game Laut: balapan hewan laut sambil berhitung bilangan bulat.',
    1,
  );

  const ubahMusik = async () => {
    const baru = !musik;
    setMusik(baru);
    if (baru) mulaiMusik(lagu);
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
    setPoin(0);
    setPoinLawan([0, 0]);
    setLayar('main');
    hentikanMusik(0.2);
    setHitung(3);
    if (musik) bipHitung();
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
    const didapat = poinJawaban(ok, runtun);
    setDapat(didapat);
    setPoin((x) => x + didapat);
    setLangkah((l) => l + maju);
    const gerak = langkahLawan();
    setLawan((ls) => ls.map((l, i) => l + gerak[i]));
    setPoinLawan((ps) => ps.map((x, i) => x + gerak[i] * POIN_BENAR));
  };

  const selesai = langkah >= GARIS_FINIS || lawan.some((l) => l >= GARIS_FINIS) || ronde >= MAKS_SOAL_BALAP;

  const lanjut = () => {
    if (selesai) {
      catatKejadian('game_laut', {
        skin,
        benar,
        ronde,
        poin,
        juara: hasilAkhir(pembalap).find((p) => p.pemain)?.juara,
      });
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
        {skin && pakai3D && (
          <Suspense fallback={<div className="adegan-3d pratinjau" />}>
            <Pratinjau3D id={skin} onGagal={gagal3D} />
          </Suspense>
        )}
        <PilihSkin pilih={gantiSkin} />
        <PilihLagu lagu={lagu} ubah={ubahLagu} />
        <p className="kecil muted">Jawab benar: maju dan +10 poin. Benar beruntun dapat bonus poin; 3 beruntun = turbo 🚀. Bonus finis 30/20/10. Maks. 10 soal, poin terbanyak menang!</p>
        <button className="tombol utama penuh" disabled={!skin} onClick={mulai}>
          {skin ? `Mulai balapan bersama ${SKIN[skin].nama} →` : 'Pilih hewan dulu'}
        </button>
      </main>
    );
  }

  const namaLawan = pilihLawan(skin, Object.keys(SKIN));
  const pembalap = [
    { id: skin, nama: SKIN[skin].nama, langkah, poin, pemain: true },
    ...namaLawan.map((id, i) => ({
      id,
      nama: SKIN[id].nama,
      langkah: lawan[i],
      poin: poinLawan[i],
      pemain: false,
    })),
  ];

  if (layar === 'akhir') {
    const hasil = hasilAkhir(pembalap);
    const juara = hasil.find((p) => p.pemain)?.juara ?? 3;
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
        <table className="tabel-poin">
          <caption>Papan poin balapan</caption>
          <thead>
            <tr>
              <th>Juara</th>
              <th>Pembalap</th>
              <th>Poin</th>
              <th>Bonus finis</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {hasil.map((p) => (
              <tr key={p.id} className={p.pemain ? 'pemain' : ''}>
                <td>{p.juara === 1 ? '🥇' : p.juara === 2 ? '🥈' : '🥉'}</td>
                <td>{p.pemain ? `Kamu (${SKIN[p.id].nama})` : SKIN[p.id].nama}</td>
                <td>{p.poin}</td>
                <td>+{p.bonus}</td>
                <td>
                  <strong>{p.total}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <LintasanBalap pembalap={pembalap} pakai3D={pakai3D} gagal={gagal3D} />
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
        <span>
          Soal {ronde}/{MAKS_SOAL_BALAP} · <strong>{poin} poin</strong>
        </span>
        <span>{beruntun >= 2 ? `🔥 ${beruntun} benar beruntun` : `Finis: ${GARIS_FINIS} langkah`}</span>
      </div>
      <div className="wadah-balap">
        <LintasanBalap pembalap={pembalap} pakai3D={pakai3D} gagal={gagal3D} />
        {hitung !== null && (
          <div className="hitung-mundur" role="status" aria-live="assertive">
            <span key={hitung} className={hitung === 0 ? 'mulai' : ''}>
              {hitung === 0 ? 'MULAI!' : hitung}
            </span>
          </div>
        )}
      </div>
      {hitung !== null ? (
        <div className="kartu" style={{ marginTop: 12, textAlign: 'center' }}>
          <strong>Bersiap… 🏁</strong>
          <p className="kecil muted" style={{ margin: 0 }}>
            Soal pertama muncul setelah hitungan selesai.
          </p>
        </div>
      ) : (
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
            <Umpan
              semangat
              jenis={tepat ? 'benar' : 'salah'}
              judul={tepat ? (turbo ? `Tepat! +${dapat} poin, turbo 🚀 maju 2 langkah!` : `Tepat! +${dapat} poin, maju 1 langkah.`) : `Belum tepat. Jawabannya ${fmt(soal.jawaban)}.`}
            >
              {soal.makna}
            </Umpan>
          )}
          {sudah && (
            <button className="tombol utama penuh" onClick={lanjut}>
              {selesai ? 'Lihat hasil balapan →' : 'Soal berikutnya →'}
            </button>
          )}
        </div>
      )}
    </main>
  );
}
