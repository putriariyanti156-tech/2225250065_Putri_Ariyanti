/**
 * Teman belajar (pemandu sebaya): Bima atau Sari, siswa SMP berseragam
 * (kemeja putih, dasi biru tua), dalam SVG. Tokoh mengikuti pilihan siswa (useTokoh).
 *
 * Ekspresi & gerak tangan menyampaikan umpan balik, jadi gerakannya bermakna (CLT):
 * - 'senyum'   : sapaan biasa, diam (tanpa animasi)
 * - 'senang'   : jawaban benar → kedua tangan terangkat, melompat sekali
 * - 'mikir'    : belum tepat / sedang menulis cerita → tangan di dagu, kepala miring sekali
 * - 'semangat' : jawaban ditampilkan → mengepalkan tangan ke atas, mengangguk sekali
 * Animasi hanya diputar saat ekspresi berubah (tidak berulang terus)
 * dan dimatikan oleh prefers-reduced-motion. Warna lewat token CSS di styles.css.
 *
 * @typedef {'senyum'|'senang'|'mikir'|'semangat'} Suasana
 * @param {{suasana?:Suasana, ukuran?:number, className?:string, tokoh?:import('../lib/tokoh.js').IdTokoh}} props
 */
import { useTokoh } from '../lib/tokoh.js';

export default function TemanBelajar({ suasana = 'senyum', ukuran = 40, className = '', tokoh }) {
  const pilihan = useTokoh();
  const id = tokoh || pilihan.id;
  const sari = id === 'sari';
  return (
    <svg
      // key: ganti ekspresi/tokoh → elemen baru → animasi diputar sekali.
      key={`${id}-${suasana}`}
      className={`bima bima-${suasana} ${className}`}
      width={ukuran}
      height={ukuran}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <g style={{ stroke: 'var(--garis-karakter)' }} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {/* badan: kemeja putih */}
        <path d="M12 64 C12 50 20 45 32 45 C44 45 52 50 52 64 Z" style={{ fill: 'var(--seragam)' }} />
        {/* rambut panjang Sari (di belakang kepala, sampai bahu) */}
        {sari && (
          <path
            d="M17 27 C16 13 24 9.5 32 9.5 C40 9.5 48 13 47 27 L48.5 45 C45 47.5 41.5 45.5 41 41 L23 41 C22.5 45.5 19 47.5 15.5 45 Z"
            style={{ fill: 'var(--rambut)', stroke: 'var(--rambut)' }}
          />
        )}
        {/* leher */}
        <rect x="28" y="37" width="8" height="9" rx="2" style={{ fill: 'var(--kulit)' }} stroke="none" />
        {/* kerah & dasi */}
        <path d="M25.5 45 L32 51 L38.5 45" fill="none" />
        <path d="M30.5 50 L33.5 50 L35 59 L32 62 L29 59 Z" style={{ fill: 'var(--dasi)' }} />
        {/* lambang OSIS di saku */}
        <rect x="40" y="53" width="6" height="4.5" rx="1" style={{ fill: 'var(--m2)' }} strokeWidth="1" />
        {/* telinga (Bima) & kepala */}
        {!sari && (
          <>
            <circle cx="18.8" cy="28" r="3.4" style={{ fill: 'var(--kulit)' }} />
            <circle cx="45.2" cy="28" r="3.4" style={{ fill: 'var(--kulit)' }} />
          </>
        )}
        <circle cx="32" cy="27" r="13.5" style={{ fill: 'var(--kulit)' }} />
        {sari ? (
          <>
            {/* poni Sari & jepit rambut */}
            <path
              d="M18.6 27 C17.8 15.5 24.5 11.2 32 11.2 C39.5 11.2 46.2 15.5 45.4 27 C44 21 40 17.6 35 17.8 C33 20.5 27 22.5 18.6 27 Z"
              style={{ fill: 'var(--rambut)', stroke: 'var(--rambut)' }}
            />
            <path d="M38 15.5 L42.5 13 L42.5 18 Z M47 15.5 L42.5 13 L42.5 18 Z" style={{ fill: 'var(--m2)' }} strokeWidth="1" />
          </>
        ) : (
          <path
            d="M18.4 26 C17.6 15 24.5 10.5 32 10.5 C40 10.5 46.6 15 45.6 26 C43.5 20.5 39 18.2 34 19 C30 21.5 24 21 18.4 26 Z"
            style={{ fill: 'var(--rambut)', stroke: 'var(--rambut)' }}
          />
        )}
        <Wajah suasana={suasana} buluMata={sari} />
        <Lengan suasana={suasana} />
      </g>
    </svg>
  );
}

function Wajah({ suasana, buluMata }) {
  const garis = { stroke: 'var(--garis-karakter)' };
  const isi = { fill: 'var(--garis-karakter)' };
  // Bulu mata kecil di sudut luar mata (Sari), kecuali saat mata tersenyum.
  const bulu = buluMata && suasana !== 'senang' && (
    <g style={garis} strokeWidth="1.3">
      <path d={suasana === 'mikir' ? 'M25.7 26 L24.4 24.9' : 'M24.7 26.6 L23.3 25.5'} />
      <path d={suasana === 'mikir' ? 'M40.3 26 L41.6 24.9' : 'M39.3 26.6 L40.7 25.5'} />
    </g>
  );
  if (suasana === 'senang') {
    return (
      <g style={garis} strokeWidth="2" fill="none">
        <path d="M24.5 28.5 Q27 25.2 29.5 28.5" />
        <path d="M34.5 28.5 Q37 25.2 39.5 28.5" />
        <path d="M27.3 32.3 Q32 39.5 36.7 32.3 Z" style={isi} strokeWidth="1.4" />
        <circle cx="23.8" cy="32" r="2" style={{ fill: 'var(--pipi)' }} stroke="none" />
        <circle cx="40.2" cy="32" r="2" style={{ fill: 'var(--pipi)' }} stroke="none" />
      </g>
    );
  }
  if (suasana === 'mikir') {
    return (
      <g style={garis} strokeWidth="1.8" fill="none">
        <circle cx="28" cy="27.4" r="1.8" style={isi} stroke="none" />
        <circle cx="38" cy="27.4" r="1.8" style={isi} stroke="none" />
        {bulu}
        <path d="M35 22.6 L40.5 21.6" />
        <path d="M29 34.6 Q32 33 35.2 34.4" />
        <text x="51" y="15" fontSize="12" fontWeight="700" stroke="none" style={{ fill: 'var(--m0)' }}>
          ?
        </text>
      </g>
    );
  }
  if (suasana === 'semangat') {
    return (
      <g style={garis} strokeWidth="1.8" fill="none">
        <circle cx="27" cy="28" r="1.9" style={isi} stroke="none" />
        <circle cx="37" cy="28" r="1.9" style={isi} stroke="none" />
        {bulu}
        <path d="M24.3 23.6 L29 24.6" />
        <path d="M39.7 23.6 L35 24.6" />
        <path d="M27.5 32.4 Q32 37.6 36.5 32.4" strokeWidth="2" />
      </g>
    );
  }
  return (
    <g style={garis} strokeWidth="1.8" fill="none">
      <circle cx="27" cy="28" r="1.8" style={isi} stroke="none" />
      <circle cx="37" cy="28" r="1.8" style={isi} stroke="none" />
      {bulu}
      <path d="M28 33.4 Q32 36.6 36 33.4" />
    </g>
  );
}

/** Satu lengan: lengan baju putih, lengan bawah, dan tangan. */
function SatuLengan({ sisi, bahu, siku, tangan, kepal = false }) {
  const [tx, ty] = tangan.split(' ');
  return (
    <g className={`lengan ${sisi}`}>
      <path d={`M${bahu} L${siku} L${tangan}`} fill="none" style={{ stroke: 'var(--garis-karakter)' }} strokeWidth="6.6" />
      <path d={`M${siku} L${tangan}`} fill="none" style={{ stroke: 'var(--kulit)' }} strokeWidth="3.8" />
      <path d={`M${bahu} L${siku}`} fill="none" style={{ stroke: 'var(--seragam)' }} strokeWidth="5" />
      <circle cx={tx} cy={ty} r={kepal ? 3.6 : 3.1} style={{ fill: 'var(--kulit)' }} />
    </g>
  );
}

function Lengan({ suasana }) {
  if (suasana === 'senang') {
    return (
      <>
        <SatuLengan sisi="kiri" bahu="16 51" siku="10 42" tangan="7 32" />
        <SatuLengan sisi="kanan" bahu="48 51" siku="54 42" tangan="57 32" />
      </>
    );
  }
  if (suasana === 'mikir') {
    return <SatuLengan sisi="kanan" bahu="48 52" siku="46 46" tangan="38.5 38.5" />;
  }
  if (suasana === 'semangat') {
    return <SatuLengan sisi="kanan" bahu="48 51" siku="54 43" tangan="55 33" kepal />;
  }
  return null;
}
