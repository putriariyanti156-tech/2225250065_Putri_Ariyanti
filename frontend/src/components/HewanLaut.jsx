/**
 * Skin pemain Game Laut (SVG ringan). Warna memakai token CSS --hewan-*.
 * hadapKanan: balik gambar hewan yang aslinya menghadap kiri (untuk balapan ke kanan).
 * @param {{id: import('../lib/skin.js').IdSkin, ukuran?: number, className?: string, hadapKanan?: boolean}} props
 */
export default function HewanLaut({ id, ukuran = 64, className = '', hadapKanan = false }) {
  const balik = hadapKanan && MENGHADAP_KIRI.includes(id);
  return (
    <svg viewBox="0 0 64 64" width={ukuran} height={ukuran} className={`hewan-laut ${className}`} aria-hidden="true">
      <g transform={balik ? 'translate(64 0) scale(-1 1)' : undefined}>{GAMBAR[id] || GAMBAR.gurita}</g>
    </svg>
  );
}

const MENGHADAP_KIRI = ['badut', 'lumba', 'paus'];

const Mata = ({ x, y, r = 4 }) => (
  <g>
    <circle cx={x} cy={y} r={r} className="hl-putih" />
    <circle cx={x + r * 0.25} cy={y + r * 0.1} r={r * 0.55} className="hl-hitam" />
    <circle cx={x + r * 0.45} cy={y - r * 0.25} r={r * 0.2} className="hl-putih" />
  </g>
);

const Senyum = ({ x, y, l = 8 }) => <path d={`M${x - l / 2} ${y} q${l / 2} ${l / 2.2} ${l} 0`} className="hl-garis" />;

const GAMBAR = {
  gurita: (
    <g className="hl-gurita">
      {[10, 20, 30, 40, 50].map((x, i) => (
        <path key={x} d={`M${x + 2} 40 q${i % 2 ? 4 : -4} 10 0 20`} className="hl-tentakel" />
      ))}
      <ellipse cx="32" cy="28" rx="22" ry="20" className="hl-badan" />
      <Mata x={24} y={27} />
      <Mata x={40} y={27} />
      <Senyum x={32} y={36} />
      <circle cx="16" cy="34" r="3" className="hl-pipi" />
      <circle cx="48" cy="34" r="3" className="hl-pipi" />
    </g>
  ),
  penyu: (
    <g className="hl-penyu">
      <ellipse cx="12" cy="44" rx="7" ry="4" className="hl-kulit" />
      <ellipse cx="52" cy="44" rx="7" ry="4" className="hl-kulit" />
      <ellipse cx="14" cy="22" rx="7" ry="4" className="hl-kulit" />
      <ellipse cx="50" cy="22" rx="7" ry="4" className="hl-kulit" />
      <circle cx="32" cy="12" r="9" className="hl-kulit" />
      <ellipse cx="32" cy="34" rx="20" ry="17" className="hl-badan" />
      <path d="M32 18 l8 8 l-3 11 h-10 l-3 -11 z" className="hl-corak" />
      <Mata x={28} y={10} r={2.6} />
      <Mata x={36} y={10} r={2.6} />
      <Senyum x={32} y={15} l={5} />
    </g>
  ),
  badut: (
    <g className="hl-badut">
      <path d="M50 32 l12 -12 v24 z" className="hl-badan" />
      <ellipse cx="30" cy="32" rx="22" ry="15" className="hl-badan" />
      <path d="M22 18 q-3 14 0 28" className="hl-belang" />
      <path d="M38 18 q3 14 0 28" className="hl-belang" />
      <path d="M26 17 q6 -8 12 0" className="hl-badan" />
      <Mata x={16} y={29} />
      <Senyum x={14} y={37} l={6} />
    </g>
  ),
  lumba: (
    <g className="hl-lumba">
      <path d="M48 30 l14 -10 l-4 14 l4 12 l-14 -8 z" className="hl-badan" />
      <path d="M8 34 q4 -18 26 -16 q16 2 18 14 q-6 12 -26 10 q-10 -1 -18 -8 z" className="hl-badan" />
      <path d="M28 18 l6 -10 l4 12 z" className="hl-badan" />
      <path d="M10 36 q14 8 34 2" className="hl-perut" />
      <path d="M2 34 h8" className="hl-garis" />
      <Mata x={18} y={28} r={3.2} />
      <Senyum x={10} y={36} l={5} />
    </g>
  ),
  kepiting: (
    <g className="hl-kepiting">
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <path d={`M14 ${38 + i * 5} l-10 ${4 + i * 2}`} className="hl-kaki" />
          <path d={`M50 ${38 + i * 5} l10 ${4 + i * 2}`} className="hl-kaki" />
        </g>
      ))}
      <path d="M16 30 l-6 -14" className="hl-kaki" />
      <path d="M48 30 l6 -14" className="hl-kaki" />
      <path d="M2 14 q8 -10 14 0 q-4 -2 -6 3 z" className="hl-badan" />
      <path d="M62 14 q-8 -10 -14 0 q4 -2 6 3 z" className="hl-badan" />
      <ellipse cx="32" cy="40" rx="20" ry="14" className="hl-badan" />
      <path d="M26 28 v-8 M38 28 v-8" className="hl-garis" />
      <Mata x={26} y={18} r={3.4} />
      <Mata x={38} y={18} r={3.4} />
      <Senyum x={32} y={42} l={8} />
    </g>
  ),
  anjingLaut: (
    <g className="hl-anjing">
      <path d="M6 46 l-4 -8 l8 2 z" className="hl-badan" />
      <path d="M6 44 q2 -18 24 -20 q16 -2 22 6 q6 8 2 16 q-4 8 -24 8 q-18 0 -24 -10 z" className="hl-badan" />
      <ellipse cx="30" cy="44" rx="14" ry="5" className="hl-perut" />
      <path d="M26 50 q-4 8 -10 8 q4 -6 2 -10 z" className="hl-badan" />
      <circle cx="46" cy="30" r="12" className="hl-badan" />
      <ellipse cx="54" cy="34" rx="5" ry="4" className="hl-perut" />
      <ellipse cx="57" cy="32" rx="2.2" ry="1.6" className="hl-hitam" />
      <path d="M54 36 l8 -1 M54 37 l8 2 M54 35 l7 -3" className="hl-kumis" />
      <Mata x={44} y={27} r={3.4} />
    </g>
  ),
  cumi: (
    <g className="hl-cumi">
      {[18, 24, 30, 36, 42, 48].map((x, i) => (
        <path key={x} d={`M${x} 40 q${i % 2 ? 3 : -3} 9 0 ${i === 1 || i === 4 ? 22 : 16}`} className="hl-tentakel" />
      ))}
      <path d="M32 2 l14 10 l-4 4 l2 22 h-24 l2 -22 l-4 -4 z" className="hl-badan" />
      <path d="M20 12 l-8 10 l10 -2 z M44 12 l8 10 l-10 -2 z" className="hl-badan" />
      <circle cx="28" cy="18" r="1.6" className="hl-bintik" />
      <circle cx="36" cy="14" r="1.4" className="hl-bintik" />
      <circle cx="33" cy="24" r="1.6" className="hl-bintik" />
      <Mata x={26} y={33} r={3.6} />
      <Mata x={38} y={33} r={3.6} />
      <Senyum x={32} y={39} l={6} />
    </g>
  ),
  udang: (
    <g className="hl-udang">
      <path d="M10 44 l-8 -6 l2 10 l-2 10 l8 -6 z" className="hl-badan" />
      <path d="M10 44 q2 -20 22 -22 q18 -2 24 10 q2 8 -6 10 q-8 2 -10 -4 q-4 -6 -12 0 q-6 6 -10 10 q-6 6 -8 -4 z" className="hl-badan" />
      <path d="M22 26 q-3 9 -1 18 M30 23 q-2 9 1 17 M38 23 q0 8 3 14" className="hl-ruas" />
      <path d="M48 26 q10 -14 14 -20 M50 28 q8 -6 14 -6" className="hl-sungut" />
      {[30, 36, 42].map((x) => (
        <path key={x} d={`M${x} 40 l-2 8`} className="hl-sungut" />
      ))}
      <Mata x={49} y={30} r={3.2} />
    </g>
  ),
  paus: (
    <g className="hl-paus">
      <path d="M30 14 q-4 -8 -8 -10 M30 14 q4 -8 8 -10" className="hl-semburan" />
      <path d="M52 38 l10 -12 v8 l-4 6 l4 6 v6 z" className="hl-badan" />
      <path d="M4 40 q0 -22 26 -22 q22 0 24 20 q-2 14 -26 14 q-24 0 -24 -12 z" className="hl-badan" />
      <path d="M6 42 q20 10 44 0" className="hl-perut" />
      <Mata x={16} y={32} r={3.4} />
      <Senyum x={12} y={41} l={6} />
      <circle cx="22" cy="40" r="2.6" className="hl-pipi" />
    </g>
  ),
};
