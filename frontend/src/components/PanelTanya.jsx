import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Lembar, Pemandu, Umpan } from './ui.jsx';
import TemanBelajar from './TemanBelajar.jsx';
import { DEMO } from '../lib/mode.js';
import { ambilProfil } from '../lib/db.js';
import { adaDataPribadi, useKunciAi, aturPanelTanya, kirimTanya, periksaHitungan, tanpaTanya, useKonteksAktif, usePanelTanya } from '../lib/tanya.js';
import { useTokoh } from '../lib/tokoh.js';
import { PERTANYAAN_RMT } from '../lib/rmt.js';

const SARAN = PERTANYAAN_RMT;

/** Nama halaman bila belum ada konteks yang lebih rinci. */
function namaHalaman(jalur) {
  if (jalur.startsWith('/modul')) return 'Halaman modul';
  if (jalur.startsWith('/cerita')) return 'Petualangan Cerita';
  if (jalur.startsWith('/lab')) return 'Lab Garis Bilangan';
  if (jalur.startsWith('/progres')) return 'Halaman progres belajar';
  if (jalur.startsWith('/pengaturan')) return 'Halaman pengaturan';
  return 'Beranda (daftar modul)';
}

/**
 * Panel Tanya AI (lembar bawah), satu untuk seluruh aplikasi.
 * Percakapan hanya disimpan sementara di memori (hilang saat aplikasi ditutup), tidak di perangkat/server.
 */
export default function PanelTanya() {
  const terbuka = usePanelTanya();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const konteksRinci = useKonteksAktif();
  const konteks = konteksRinci || namaHalaman(pathname);
  const { nama } = useTokoh();
  const [pesan, setPesan] = useState(/** @type {import('../lib/tanya.js').Pesan[]} */ ([]));
  const [teks, setTeks] = useState('');
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState('');
  const [bergabung, setBergabung] = useState(true);
  const ujung = useRef(null);
  const tutup = useCallback(() => aturPanelTanya(false), []);

  // Panel tertutup sendiri bila pindah ke halaman tanpa Tanya AI (mis. tes).
  useEffect(() => {
    if (terbuka && tanpaTanya(pathname)) tutup();
  }, [pathname, terbuka, tutup]);

  useEffect(() => {
    if (terbuka) ambilProfil().then((p) => setBergabung(!!p?.tokenPerangkat));
  }, [terbuka]);

  useEffect(() => {
    ujung.current?.scrollIntoView({ block: 'end' });
  }, [pesan, memuat]);

  const kirim = async (isi = teks) => {
    const tanya = isi.trim();
    if (tanya.length < 2 || memuat) return;
    setGalat('');
    const riwayat = pesan;
    setPesan([...riwayat, { peran: 'siswa', teks: tanya }]);
    setTeks('');
    setMemuat(true);
    try {
      const jawaban = await kirimTanya(tanya, konteks, riwayat);
      setPesan((p) => [...p, { peran: 'ai', teks: jawaban }]);
    } catch (e) {
      setGalat(e.message || 'Tanya AI belum bisa dipakai. Coba lagi nanti.');
    } finally {
      setMemuat(false);
    }
  };

  const kunciAi = useKunciAi();
  const tersedia = !!kunciAi || (!DEMO && bergabung);

  return (
    <Lembar terbuka={terbuka} tutup={tutup} judul={`💬 Tanya ${nama}`}>
      <div className="tumpuk">
        <p className="tanya-konteks kecil">
          📍 Kamu sedang di: <strong>{konteks.length > 90 ? `${konteks.slice(0, 88)}…` : konteks}</strong>
        </p>

        {!tersedia && (
          <Umpan jenis="info" judul="Tanya AI belum bisa dipakai di sini">
            {DEMO
              ? 'Tempel kunci AI (Gemini gratis) di Pengaturan untuk menyalakan Tanya AI di perangkat ini.'
              : 'Bergabung ke kelas, atau tempel kunci AI di Pengaturan.'}
            {(
              <div style={{ marginTop: 8 }}>
                <button
                  className="tombol tipis"
                  onClick={() => {
                    tutup();
                    nav('/pengaturan');
                  }}
                >
                  Buka Pengaturan
                </button>
              </div>
            )}
          </Umpan>
        )}

        {tersedia && pesan.length === 0 && (
          <Pemandu>Tanya apa saja tentang bagian ini. Aku bantu kamu berpikir, bukan sekadar memberi jawaban!</Pemandu>
        )}

        <div className="tanya-log" aria-live="polite">
          {pesan.map((p, i) =>
            p.peran === 'siswa' ? (
              <div key={i} className="gelembung siswa">
                {p.teks}
              </div>
            ) : (
              <JawabanAi key={i} teks={p.teks} />
            ),
          )}
          {memuat && <Pemandu suasana="mikir">Sebentar, aku sedang berpikir…</Pemandu>}
          <div ref={ujung} />
        </div>

        {galat && <Umpan jenis="info">{galat}</Umpan>}

        {tersedia && (
          <>
            {pesan.length === 0 && (
            <div className="saran-tanya" role="group" aria-label="Contoh pertanyaan">
              {SARAN.map((s) => (
                <button key={s} type="button" className="chip" disabled={memuat} onClick={() => kirim(s)}>
                  {s}
                </button>
              ))}
            </div>
            )}
            <form
              className="tumpuk"
              onSubmit={(e) => {
                e.preventDefault();
                kirim();
              }}
            >
              <label htmlFor="tanya-input" className="sr-only">
                Pertanyaanmu
              </label>
              <textarea
                id="tanya-input"
                value={teks}
                maxLength={400}
                rows={2}
                placeholder="Tulis pertanyaanmu…"
                onChange={(e) => setTeks(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    kirim();
                  }
                }}
                style={{ minHeight: 64 }}
              />
              {adaDataPribadi(teks) && <p className="kecil" style={{ margin: 0, color: 'var(--error)' }}>⚠️ Jangan tulis email atau nomor HP. Bagian itu akan disamarkan.</p>}
              <button className="tombol utama penuh" type="submit" disabled={memuat || teks.trim().length < 2}>
                Kirim pertanyaan
              </button>
            </form>
            <p className="kecil muted" style={{ margin: 0 }}>
              Jangan tulis nama, alamat, atau nomor HP. Jawaban AI bisa keliru; hitungannya diperiksa ulang oleh aplikasi.
            </p>
          </>
        )}
      </div>
    </Lembar>
  );
}

/** Satu jawaban AI, plus peringatan bila ada hitungan yang keliru menurut mesin matematika. */
function JawabanAi({ teks }) {
  const keliru = periksaHitungan(teks);
  return (
    <div className="baris-ai">
      <TemanBelajar ukuran={32} />
      <div className="gelembung ai">
        {teks}
        {keliru.length > 0 && (
          <div className="peringatan-hitung" role="note">
            ⚠️ Aplikasi menemukan hitungan yang keliru:
            {keliru.map((k) => (
              <div key={k.ditulis}>
                <s>{k.ditulis}</s> → yang benar: <strong>{k.seharusnya}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
