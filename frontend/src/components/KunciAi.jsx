import { useState } from 'react';
import { aturKunciAi, jenisKunciAi, useKunciAi } from '../lib/tanya.js';

/** Isian kunci AI (Gemini gratis atau DeepSeek) untuk menyalakan Tanya AI di perangkat ini, tanpa server. */
export default function KunciAi() {
  const kunci = useKunciAi();
  const [isi, setIsi] = useState('');
  return (
    <section className="kartu tumpuk">
      <h2>💬 Tanya AI</h2>
      {kunci ? (
        <>
          <p className="kecil" style={{ margin: 0 }}>
            ✓ Tanya AI aktif memakai {jenisKunciAi(kunci) === 'gemini' ? 'Gemini' : 'DeepSeek'} (kunci …{kunci.slice(-4)}).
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
          <label htmlFor="kunciAi">Kunci API Gemini (gratis) atau DeepSeek</label>
          <input id="kunciAi" type="password" autoComplete="off" value={isi} onChange={(e) => setIsi(e.target.value)} placeholder="AQ.… / AIza… atau sk-…" />
          <p className="kecil muted" style={{ margin: 0 }}>
            Kunci Gemini gratis: aistudio.google.com/apikey. Kunci hanya disimpan di browser ini; jangan dibagikan.
          </p>
          <button className="tombol utama" type="submit" disabled={!jenisKunciAi(isi)}>
            Simpan kunci
          </button>
        </form>
      )}
    </section>
  );
}
