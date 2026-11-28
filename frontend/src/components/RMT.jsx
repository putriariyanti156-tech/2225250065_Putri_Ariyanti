import { useState } from 'react';
import { Kaki, Kemajuan, Pemandu } from './ui.jsx';
import { FASE_TAHAP, FUNGSI_KOGNITIF, rencanaModul } from '../lib/rmt.js';
import { catatKejadian } from '../lib/db.js';
import { useKonteksTanya } from '../lib/tanya.js';

/** Label fase RMT di bawah navigasi tahap. */
export function LabelFase({ tahap }) {
  const f = FASE_TAHAP[tahap];
  if (!f) return null;
  return (
    <p className="kecil muted label-fase" style={{ margin: '0 0 12px' }}>
      <span className="lencana">{f.fase}</span> {f.nama}
    </p>
  );
}

/** Chip fungsi kognitif yang bisa dibuka untuk melihat artinya (mediasi makna). */
export function ChipFungsi({ kunci }) {
  const f = FUNGSI_KOGNITIF[kunci];
  if (!f) return null;
  return (
    <details className="chip-fungsi">
      <summary>
        🧠 {f.nama} <span className="muted" aria-hidden="true">ⓘ</span>
      </summary>
      <span className="kecil">{f.arti}</span>
    </details>
  );
}

/**
 * Fase I RMT: orientasi sebelum materi.
 * Kartu 1 = intensionalitas & makna (tujuan, kenapa penting).
 * Kartu 2 = fungsi kognitif & alat berpikir yang akan dipakai.
 */
export function TahapOrientasi({ modul, lanjut }) {
  const r = rencanaModul(modul.id);
  const [i, setI] = useState(0);
  useKonteksTanya(r ? `Orientasi RMT. Tujuan: ${modul.tujuan} Fungsi kognitif: ${r.daftarFungsi.map((f) => f.nama).join(', ')}.` : null, 1);
  if (!r) {
    return (
      <button className="tombol utama penuh" onClick={lanjut}>
        Mulai →
      </button>
    );
  }
  return (
    <>
      <div className="tumpuk">
        <Kemajuan total={2} aktif={i} />
        {i === 0 ? (
          <article className="kartu tumpuk" aria-live="polite">
            <h2>🎯 Tujuanmu hari ini</h2>
            <p style={{ margin: 0 }}>{modul.tujuan}</p>
            <p className="kecil" style={{ margin: 0 }}>
              <strong>Kenapa penting?</strong> {r.makna}
            </p>
          </article>
        ) : (
          <article className="kartu tumpuk" aria-live="polite">
            <h2>🧠 Cara berpikirmu</h2>
            <div className="daftar-fungsi">
              {r.daftarFungsi.map((f) => (
                <ChipFungsi key={f.kunci} kunci={f.kunci} />
              ))}
            </div>
            <p className="kecil" style={{ margin: 0 }}>
              <strong>🛠️ Alat berpikir:</strong> {r.alat}
            </p>
          </article>
        )}
        {i === 0 && <Pemandu>Ingat dulu: apa yang sudah kamu tahu tentang ini?</Pemandu>}
      </div>
      <Kaki>
        <button className="tombol tipis" disabled={i === 0} onClick={() => setI(0)}>
          ← Kembali
        </button>
        <button className="tombol utama" onClick={() => (i === 0 ? setI(1) : lanjut())}>
          {i === 0 ? 'Lanjut →' : 'Aku siap, mulai →'}
        </button>
      </Kaki>
    </>
  );
}

const PILIHAN_TANTANGAN = ['Ringkasan', 'Contoh', 'Latihan', 'Jelaskan kembali', 'Tantangan Literasi'];

/**
 * Refleksi RMT (aktivitas belajar): sadari fungsi kognitif yang dipakai,
 * evaluasi bagian tersulit, lalu bawa ide ke konteks lain (transendensi).
 */
export function RefleksiRMT({ modul, selesai }) {
  const r = rencanaModul(modul.id);
  const [dipakai, setDipakai] = useState(/** @type {string[]} */ ([]));
  const [tantangan, setTantangan] = useState('');
  if (!r) {
    return (
      <button className="tombol utama penuh" onClick={selesai}>
        Lanjut →
      </button>
    );
  }
  const ubah = (k) => setDipakai((d) => (d.includes(k) ? d.filter((x) => x !== k) : [...d, k]));
  const kirim = () => {
    catatKejadian('refleksi_rmt', { modulId: modul.id, fungsi: dipakai, tantangan });
    selesai();
  };
  return (
    <div className="tumpuk">
      <div className="kartu tumpuk">
        <strong>Cara berpikir mana yang kamu pakai?</strong>
        <div className="saran-tanya" role="group" aria-label="Fungsi kognitif yang dipakai">
          {r.daftarFungsi.map((f) => (
            <button key={f.kunci} type="button" className={`chip ${dipakai.includes(f.kunci) ? 'dipilih' : ''}`} aria-pressed={dipakai.includes(f.kunci)} onClick={() => ubah(f.kunci)}>
              {dipakai.includes(f.kunci) ? '✓ ' : ''}
              {f.nama}
            </button>
          ))}
        </div>
      </div>
      <div className="kartu tumpuk">
        <strong>Bagian mana yang paling menantang?</strong>
        <div className="saran-tanya" role="radiogroup" aria-label="Bagian paling menantang">
          {PILIHAN_TANTANGAN.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={tantangan === t} className={`chip ${tantangan === t ? 'dipilih' : ''}`} onClick={() => setTantangan(t)}>
              {tantangan === t ? '✓ ' : ''}
              {t}
            </button>
          ))}
        </div>
      </div>
      <Pemandu>{r.transendensi}</Pemandu>
      <button className="tombol utama penuh" disabled={dipakai.length === 0 || !tantangan} onClick={kirim}>
        Lanjut →
      </button>
    </div>
  );
}
