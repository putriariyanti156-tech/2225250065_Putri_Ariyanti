import { useEffect, useMemo, useRef } from 'react';
import { kalimatSemangat } from '../lib/semangat.js';
import { useNavigate } from 'react-router-dom';
import TemanBelajar from './TemanBelajar.jsx';
import { useTokoh } from '../lib/tokoh.js';
import TombolTanya from './TombolTanya.jsx';

export function Kepala({ judul, kembali = '/', kanan = null }) {
  const nav = useNavigate();
  return (
    <header className="kepala">
      {kembali !== null && (
        <button className="tombol-kembali" onClick={() => nav(kembali)} aria-label="Kembali">
          ←
        </button>
      )}
      <h1>{judul}</h1>
      {kanan}
      <TombolTanya />
    </header>
  );
}

export function Kaki({ children }) {
  return (
    <div className="kaki">
      <div className="kaki-isi">{children}</div>
    </div>
  );
}

/**
 * Umpan balik: selalu ikon + teks, bukan warna saja.
 * semangat: bila jawaban salah, tambahkan satu kalimat penyemangat
 *   (true = dengan wajah teman belajar kecil, 'teks' = kalimat saja).
 *   Hanya untuk jawaban siswa di latihan/cerita, bukan pesan galat atau tes.
 * @param {{jenis?:'info'|'benar'|'salah', judul?:any, children?:any, semangat?:boolean|'teks'}} props
 */
export function Umpan({ jenis = 'info', judul, children, semangat = false }) {
  const ikon = jenis === 'benar' ? '✓' : jenis === 'salah' ? '✗' : 'ℹ';
  const isi = typeof children === 'string' ? children : '';
  // Kalimat baru setiap kali umpan balik salah berganti isi.
  const kalimat = useMemo(() => (semangat && jenis === 'salah' ? kalimatSemangat() : ''), [semangat, jenis, judul, isi]);
  return (
    <div className={`umpan ${jenis}`} role="status" aria-live="polite">
      <span className="ikon" aria-hidden="true">
        {ikon}
      </span>
      <div style={{ minWidth: 0 }}>
        {judul && <strong>{judul}</strong>}
        {children && <div>{children}</div>}
        {kalimat && (
          <div className="kalimat-semangat">
            {semangat === true && <TemanBelajar suasana="semangat" ukuran={30} />}
            <span>{kalimat}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** @param {{children:any, suasana?:import('./TemanBelajar.jsx').Suasana}} props */
export function Pemandu({ children, suasana = 'senyum' }) {
  const { nama } = useTokoh();
  if (!children) return null;
  return (
    <div className="pemandu">
      <TemanBelajar suasana={suasana} ukuran={44} className="wajah-bima" />
      <div>
        <span className="sr-only">Kata {nama}, teman belajarmu: </span>
        {children}
      </div>
    </div>
  );
}

/** Lembar bawah (modal) dengan tombol tutup dan tombol Escape. */
export function Lembar({ terbuka, tutup, judul, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!terbuka) return undefined;
    const tekan = (e) => e.key === 'Escape' && tutup();
    window.addEventListener('keydown', tekan);
    ref.current?.focus();
    return () => window.removeEventListener('keydown', tekan);
  }, [terbuka, tutup]);
  if (!terbuka) return null;
  return (
    <div className="latar" onClick={tutup}>
      <div
        className="lembar"
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        tabIndex={-1}
        ref={ref}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="baris ujung" style={{ marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>{judul}</h2>
          <button className="tombol tipis" onClick={tutup}>
            Tutup
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Kemajuan({ total, aktif }) {
  return (
    <div className="kemajuan" aria-label={`Bagian ${aktif + 1} dari ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i <= aktif ? 'aktif' : ''} />
      ))}
    </div>
  );
}

export function Bintang({ n = 0 }) {
  return (
    <span className="bintang" aria-label={`${n} dari 3 bintang`}>
      {'★'.repeat(n)}
      {'☆'.repeat(3 - n)}
    </span>
  );
}
