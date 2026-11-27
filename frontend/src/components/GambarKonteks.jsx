import { fmt, fmtOperand } from '../lib/math/format.js';

const W = 360;
const H = 250;
const ATAS = 14;
const BAWAH = 14;
const X_SUMBU = 52;
const X_AREA = X_SUMBU + 8;

/** Pembulatan ke atas ke kelipatan `k`. */
const ke = (v, k) => Math.ceil(v / k) * k;

/**
 * Pengaturan gambar tiap tema. Semua tema memakai garis bilangan VERTIKAL dengan
 * titik 0 yang bermakna dalam cerita (permukaan laut, 0°C, lantai dasar, …):
 * di atas 0 positif, di bawah 0 negatif. Warna lewat token CSS.
 */
const TEMA_GAMBAR = {
  laut: {
    nol: 'permukaan laut',
    atas: 'var(--laut-langit)',
    bawah: 'url(#gradien-laut)',
    garis: 'ombak',
    satuan: (v) => `${fmt(v)} m`,
    ikon: '🤖',
    ikonA: '🐟',
    ikonB: '🐠',
  },
  suhu: {
    nol: '0°C',
    atas: 'var(--m2-soft)',
    bawah: 'var(--m3-soft)',
    labelAtas: '☀️ hangat',
    labelBawah: '❄️ dingin',
    satuan: (v) => `${fmt(v)}°C`,
    ikon: '🌡️',
  },
  lift: {
    nol: 'lantai dasar',
    atas: 'var(--m5-soft)',
    bawah: 'var(--highlight)',
    labelAtas: '🏢 gedung',
    labelBawah: 'bawah tanah',
    garis: 'lantai',
    satuan: (v) => `lantai ${fmt(v)}`,
    ikon: '🛗',
  },
  pendaki: {
    nol: '⛺ pos istirahat',
    atas: 'var(--m4-soft)',
    bawah: 'var(--highlight)',
    labelBawah: 'lembah',
    garis: 'gunung',
    satuan: (v) => `${fmt(v)} m`,
    ikon: '🧗',
  },
  game: {
    nol: 'skor 0',
    atas: 'var(--m0-soft)',
    bawah: 'var(--m2-soft)',
    labelAtas: 'skor positif',
    labelBawah: 'skor negatif',
    satuan: (v) => `${fmt(v)} poin`,
    ikon: '🎮',
  },
  kuis: {
    nol: 'skor 0',
    atas: 'var(--m5-soft)',
    bawah: 'var(--m6-soft)',
    labelAtas: 'skor positif',
    labelBawah: 'skor negatif',
    satuan: (v) => `${fmt(v)} poin`,
    ikon: '🏆',
  },
  warung: {
    nol: 'impas',
    atas: 'var(--m4-soft)',
    bawah: 'var(--m2-soft)',
    labelAtas: '📈 untung',
    labelBawah: '📉 rugi',
    satuan: (v) => `${fmt(v)} ribu`,
    ikon: '🛒',
  },
};

/**
 * Gambar konteks untuk soal cerita.
 * Sebelum dijawab hanya menampilkan data yang ada di cerita (tidak membocorkan jawaban);
 * setelah selesai, hasilnya digambar (penanda meluncur sekali ke posisi akhir).
 *
 * @param {{tema: import('../lib/cerita.js').Tema, soal: import('../lib/cerita.js').SoalCerita, selesai: boolean}} props
 */
export default function GambarKonteks({ tema, soal, selesai }) {
  const t = TEMA_GAMBAR[tema] || TEMA_GAMBAR.game;
  const { operasi, a, b, jawaban: r } = soal;
  const nilai = operasi === '+' ? [a, r] : operasi === '−' ? [a, b] : operasi === '×' ? [0, r] : [0, a, r];
  const m = Math.max(...nilai.map(Math.abs), 1);
  const langkah = m <= 10 ? 2 : m <= 25 ? 5 : m <= 50 ? 10 : 20;
  const hi = Math.max(ke(Math.max(0, ...nilai) + langkah / 2, langkah), langkah * 2);
  const lo = -Math.max(ke(Math.max(0, ...nilai.map((v) => -v)) + langkah / 2, langkah), langkah * 2);
  const y = (v) => ATAS + ((hi - v) * (H - ATAS - BAWAH)) / (hi - lo);
  const y0 = y(0);
  const s = t.satuan;

  const ticks = [];
  for (let v = lo; v <= hi; v += langkah) ticks.push(v);
  const warnaArah = (d) => (d >= 0 ? 'var(--positive)' : 'var(--negative)');

  let isi = null;
  let ket = '';
  if (operasi === '+') {
    ket = `Mulai di ${s(a)}.${selesai ? ` Berakhir di ${s(r)}.` : ''}`;
    isi = (
      <>
        <Penanda x={100} y={y(a)} label="awal" ikon={t.ikon} redup={selesai} />
        {selesai && (
          <>
            <Panah x={145} dari={y(a)} ke={y(r)} warna={warnaArah(r - a)} label={`${r - a > 0 ? '+' : ''}${fmt(r - a)}`} />
            <Penanda x={180} y={y(r)} label="akhir" ikon={t.ikon} bergerak={y(a) - y(r)} />
          </>
        )}
      </>
    );
  } else if (operasi === '−') {
    ket = `A (pertama) = ${s(a)}, B (kedua) = ${s(b)}.${selesai ? ` A − B = ${fmt(r)}.` : ''}`;
    isi = (
      <>
        <Penanda x={100} y={y(a)} label="A" ikon={t.ikonA || t.ikon} />
        <Penanda x={160} y={y(b)} label="B" ikon={t.ikonB || t.ikon} />
        {selesai && r !== 0 && <Panah x={205} dari={y(b)} ke={y(a)} warna={warnaArah(r)} label={fmt(r)} />}
      </>
    );
  } else if (operasi === '×') {
    ket = `Mulai di 0. Berubah ${fmt(b)} sebanyak ${a} kali.${selesai ? ` Total ${fmt(r)}.` : ''}`;
    isi = (
      <>
        <Penanda x={100} y={y0} label="awal" ikon={t.ikon} redup={selesai} />
        {selesai && (
          <>
            {Array.from({ length: a }, (_, k) => (
              <circle key={k} cx={145} cy={y((k + 1) * b)} r="3" style={{ fill: warnaArah(b) }} />
            ))}
            <Panah x={145} dari={y0} ke={y(r)} warna={warnaArah(r)} label={`${a} × ${fmtOperand(b)}`} tipis />
            <Penanda x={205} y={y(r)} label="akhir" ikon={t.ikon} bergerak={y0 - y(r)} />
          </>
        )}
      </>
    );
  } else {
    ket = `Dari 0 ke ${fmt(a)} dalam ${b} bagian sama.${selesai ? ` Tiap bagian ${fmt(r)}.` : ''}`;
    isi = (
      <>
        <Penanda x={100} y={y0} label="awal" ikon={t.ikon} />
        <Penanda x={100} y={y(a)} label={`${b} bagian`} ikon="🚩" />
        {selesai &&
          Array.from({ length: b }, (_, k) => (
            <circle key={k} cx={185} cy={y((k + 1) * r)} r="3.4" style={{ fill: warnaArah(r) }} />
          ))}
      </>
    );
  }

  const lebarArea = W - X_AREA;
  return (
    <figure className="gambar-konteks" style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Gambar ${t.nol}. Di atas 0 positif, di bawah 0 negatif. ${ket}`}>
        <defs>
          <linearGradient id="gradien-laut" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--laut-atas)' }} />
            <stop offset="1" style={{ stopColor: 'var(--laut-dalam)' }} />
          </linearGradient>
          <marker id="konteks-panah-pos" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" style={{ fill: 'var(--positive)' }} />
          </marker>
          <marker id="konteks-panah-neg" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" style={{ fill: 'var(--negative)' }} />
          </marker>
        </defs>

        {/* bagian positif (atas 0) & negatif (bawah 0) */}
        <rect x={X_AREA} y={ATAS} width={lebarArea} height={y0 - ATAS} rx="6" style={{ fill: t.atas }} />
        <rect x={X_AREA} y={y0} width={lebarArea} height={H - BAWAH - y0} rx="6" style={{ fill: t.bawah }} />
        <Hiasan jenis={t.garis} y0={y0} y={y} ticks={ticks} />
        <Label x={W - 6} y={y0 - 11} teks={t.nol} kanan />

        {/* sumbu vertikal dengan label: positif biru, negatif oranye */}
        <line x1={X_SUMBU} y1={ATAS} x2={X_SUMBU} y2={H - BAWAH} style={{ stroke: 'var(--text)' }} strokeWidth="2" />
        {ticks.map((v) => (
          <g key={v}>
            <line x1={X_SUMBU - 5} y1={y(v)} x2={X_SUMBU + 5} y2={y(v)} style={{ stroke: 'var(--text)' }} strokeWidth={v === 0 ? 2.5 : 1.2} />
            <text
              x={X_SUMBU - 9}
              y={y(v) + 4}
              textAnchor="end"
              fontSize="12"
              fontWeight={v === 0 ? 700 : 400}
              style={{ fill: v < 0 ? 'var(--negative)' : v > 0 ? 'var(--positive)' : 'var(--text)' }}
            >
              {fmt(v)}
            </text>
          </g>
        ))}
        {isi}
      </svg>
      <figcaption className="kecil muted" style={{ marginTop: 4 }}>
        {(t.labelAtas || t.labelBawah) && (
          <span style={{ display: 'block' }}>
            {t.labelAtas && `${t.labelAtas} di atas 0`}
            {t.labelAtas && t.labelBawah && ' · '}
            {t.labelBawah && `${t.labelBawah} di bawah 0`}
          </span>
        )}
        {ket}
      </figcaption>
    </figure>
  );
}

/** Garis 0 dan hiasan khas tiap tema (ombak, lantai gedung, lereng gunung). */
function Hiasan({ jenis, y0, y, ticks }) {
  if (jenis === 'ombak') {
    const d = Array.from({ length: 14 }, (_, i) => {
      const x = X_AREA + (i * (W - X_AREA)) / 13;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${(y0 + (i % 2 ? 2.5 : -2.5)).toFixed(1)}`;
    }).join(' ');
    return <path d={d} fill="none" style={{ stroke: 'var(--laut-ombak)' }} strokeWidth="2.5" strokeLinejoin="round" />;
  }
  if (jenis === 'lantai') {
    return (
      <g>
        <rect x={X_AREA + 20} y={y(ticks[ticks.length - 1])} width="170" height={y(ticks[0]) - y(ticks[ticks.length - 1])} fill="none" style={{ stroke: 'var(--muted)' }} strokeWidth="1.5" />
        {ticks.map((v) => (
          <line key={v} x1={X_AREA + 20} y1={y(v)} x2={X_AREA + 190} y2={y(v)} style={{ stroke: 'var(--muted)' }} strokeWidth="1" strokeDasharray="4 3" />
        ))}
        <line x1={X_AREA} y1={y0} x2={W} y2={y0} style={{ stroke: 'var(--text)' }} strokeWidth="3" />
      </g>
    );
  }
  if (jenis === 'gunung') {
    return (
      <g>
        <path d={`M${X_AREA + 4},${y0} L${X_AREA + 110},${ATAS + 6} L${X_AREA + 230},${y0} Z`} style={{ fill: 'var(--m4)', opacity: 0.18 }} />
        <line x1={X_AREA} y1={y0} x2={W} y2={y0} style={{ stroke: 'var(--text)' }} strokeWidth="2.5" />
      </g>
    );
  }
  return <line x1={X_AREA} y1={y0} x2={W} y2={y0} style={{ stroke: 'var(--text)' }} strokeWidth="2.5" />;
}

/** Label teks dengan latar agar terbaca di atas warna latar apa pun. */
function Label({ x, y, teks, kanan = false }) {
  const lebar = [...teks].length * 6.4 + 12;
  const kiri = kanan ? x - lebar : x;
  return (
    <g>
      <rect x={kiri} y={y - 10} width={lebar} height="17" rx="8" style={{ fill: 'var(--surface)', opacity: 0.92 }} />
      <text x={kiri + lebar / 2} y={y + 3} textAnchor="middle" fontSize="11" fontWeight="700" style={{ fill: 'var(--text)' }}>
        {teks}
      </text>
    </g>
  );
}

/**
 * Penanda posisi. `bergerak`: jarak (satuan SVG) dari posisi awal,
 * sehingga penanda meluncur sekali dari awal ke posisi ini.
 */
function Penanda({ x, y, label, ikon, redup = false, bergerak = 0 }) {
  return (
    <g className={bergerak ? 'penanda-konteks bergerak' : 'penanda-konteks'} style={{ opacity: redup ? 0.45 : 1, '--dari': `${bergerak}px` }}>
      <circle cx={x} cy={y} r="11" style={{ fill: 'var(--surface)', stroke: 'var(--text)' }} strokeWidth="1.5" />
      <text x={x} y={y + 5} textAnchor="middle" fontSize="13">
        {ikon}
      </text>
      <Label x={x + 15} y={y} teks={label} />
    </g>
  );
}

function Panah({ x, dari, ke: sampai, warna, label, tipis = false }) {
  const jarak = Math.abs(dari - sampai);
  if (jarak < 4) return null;
  const arahTurun = sampai > dari;
  // Jarak dari ujung penanda; dikecilkan untuk gerakan pendek agar garis panah tetap terlihat.
  const sela = Math.min(12, Math.max(0, (jarak - 24) / 2));
  return (
    <g>
      <line
        x1={x}
        y1={dari + (arahTurun ? sela : -sela)}
        x2={x}
        y2={sampai + (arahTurun ? -sela : sela)}
        style={{ stroke: warna }}
        strokeWidth={tipis ? 2 : 3}
        strokeDasharray={tipis ? '4 3' : undefined}
        markerEnd={`url(#${warna === 'var(--negative)' ? 'konteks-panah-neg' : 'konteks-panah-pos'})`}
      />
      <Label x={x + 6} y={(dari + sampai) / 2} teks={label} />
    </g>
  );
}
