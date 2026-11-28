import { useState } from 'react';
import { aturKunciAi, useKunciAi } from '../lib/tanya.js';

/** Isian kunci DeepSeek untuk menyalakan Tanya AI di perangkat ini, tanpa server. */
export default function KunciAi() {
  const kunci = useKunciAi();
  const [isi, setIsi] = useState('');
  return (
    <section className="kartu tumpuk">
      <h2>💬 Tanya AI</h2>
      {kunci ? (
        <>
          <p className="kecil" style={{ margin: 0 }}>
            ✓ Tanya AI aktif di perangkat ini (kunci …{kunci.slice(-4)}).
          </p>
          <button className="tombol tipis" onClick={() => aturKunciAi('')}>
            Hapus kunci
          </button>
        </>
      ) : (
        <form
          className="tumpuk"
          onSubmit={(e) => {
            e.preventDefault();
            if (isi.trim()) aturKunciAi(isi);
            setIsi('');
          }}
        >
          <label htmlFor="kunciAi">Kunci API DeepSeek</label>
          <input id="kunciAi" type="password" autoComplete="off" value={isi} onChange={(e) => setIsi(e.target.value)} placeholder="sk-…" />
          <p className="kecil muted" style={{ margin: 0 }}>
            Kunci hanya disimpan di browser ini. Jangan bagikan ke orang lain.
          </p>
          <button className="tombol utama" type="submit" disabled={!isi.trim().startsWith('sk-')}>
            Simpan kunci
          </button>
        </form>
      )}
    </section>
  );
}
