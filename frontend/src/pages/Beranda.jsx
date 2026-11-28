import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { MODUL } from '../lib/konten.js';
import { db } from '../lib/db.js';
import { useProfil } from '../App.jsx';
import { useTokoh } from '../lib/tokoh.js';
import { Bintang } from '../components/ui.jsx';
import PasangAplikasi from '../components/PasangAplikasi.jsx';
import TombolTanya from '../components/TombolTanya.jsx';

const LABEL_STATUS = { belum: 'Belum', sedang: 'Sedang', selesai: 'Selesai' };

export function NavBawah() {
  return (
    <nav className="kaki" aria-label="Navigasi utama">
      <div className="kaki-isi">
        <NavLink className="tombol tipis" to="/" end>🏠 Beranda</NavLink>
        <NavLink className="tombol tipis" to="/lab">📏 Lab</NavLink>
        <NavLink className="tombol tipis" to="/progres">📊 Progres</NavLink>
        <NavLink className="tombol tipis" to="/pengaturan" aria-label="Pengaturan">⚙</NavLink>
      </div>
    </nav>
  );
}

export default function Beranda() {
  const { profil } = useProfil();
  const { nama: namaTeman } = useTokoh();
  const [progres, setProgres] = useState({});
  const [tes, setTes] = useState({});

  useEffect(() => {
    (async () => {
      const p = await db.progres.toArray();
      setProgres(Object.fromEntries(p.map((x) => [x.modulId, x])));
      const t = await db.hasilTes.toArray();
      const akhir = {};
      t.forEach((x) => {
        if (!akhir[x.jenis] || akhir[x.jenis].waktu < x.waktu) akhir[x.jenis] = x;
      });
      setTes(akhir);
    })();
  }, []);

  const tesAwalBelum = ['prasyarat', 'pretest', 'literasiPre'].find((j) => !tes[j]);
  const perluPenguatan = tes.prasyarat && tes.prasyarat.skor < 60;
  const m7Selesai = progres.M7?.status === 'selesai';
  const tesAkhirBelum = ['posttest', 'literasiPost'].find((j) => !tes[j]);
  const jumlahSelesai = MODUL.filter((m) => progres[m.id]?.status === 'selesai').length;
  const totalBintang = Object.values(progres).reduce((n, p) => n + (p.bintang || 0), 0);

  return (
    <main className="halaman">
      <header className="kepala">
        <h1>
          <span className="merek" style={{ display: 'block' }}>Bilabul</span>
          Halo, {profil?.kodeSiswa} 👋
        </h1>
        <span className="kecil">{profil?.kelas}</span>
        <TombolTanya />
      </header>

      <div className="tumpuk">
        <section className="sambutan" aria-label="Progres belajarmu">
          <div className="baris ujung" style={{ alignItems: 'flex-end' }}>
            <div>
              <span className="kecil muted">Modul selesai</span>
              <div className="angka-besar">
                {jumlahSelesai}
                <span className="kecil muted" style={{ fontWeight: 400 }}> dari {MODUL.length}</span>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span className="kecil muted">Bintang</span>
              <div className="angka-besar" style={{ color: 'var(--star)' }}>★ {totalBintang}</div>
            </div>
          </div>
          <div className="batang" style={{ marginTop: 10 }} role="progressbar" aria-valuemin={0} aria-valuemax={MODUL.length} aria-valuenow={jumlahSelesai}>
            <div style={{ width: `${(jumlahSelesai / MODUL.length) * 100}%` }} />
          </div>
        </section>

        <PasangAplikasi ringkas />

        {tesAwalBelum && (
          <div className="kartu" style={{ borderColor: 'var(--primary)', borderWidth: 2 }}>
            <strong>Tes awal belum selesai</strong>
            <p className="kecil">Tes singkat ini membantu kami melihat kemampuan awalmu.</p>
            <Link className="tombol utama" to={`/tes/${tesAwalBelum}`}>
              Kerjakan tes
            </Link>
          </div>
        )}

        {perluPenguatan && (
          <div className="kartu">
            <strong>Saran untukmu</strong>
            <p className="kecil" style={{ margin: 0 }}>Mulai dari Modul 0 untuk menguatkan dasar-dasarnya dulu, ya.</p>
          </div>
        )}

        <Link to="/cerita" className="kartu kartu-modul kartu-cerita-ajak">
          <span className="nomor-modul" aria-hidden="true">✨</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ display: 'block' }}>Petualangan Cerita</strong>
            <span className="kecil muted">Pecahkan soal cerita seru bersama {namaTeman}.</span>
          </span>
        </Link>

        <Link to="/game" className="kartu kartu-modul kartu-cerita-ajak">
          <span className="nomor-modul" aria-hidden="true">🐙</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ display: 'block' }}>Game Laut</strong>
            <span className="kecil muted">Menyelam dengan hewan laut pilihanmu sambil berhitung.</span>
          </span>
        </Link>

        <h2 style={{ marginTop: 20 }}>Modul belajar</h2>
        {MODUL.map((m, i) => {
          const p = progres[m.id];
          const status = p?.status || 'belum';
          return (
            <Link
              key={m.id}
              to={`/modul/${m.id}`}
              className="kartu kartu-modul"
              style={{ '--warna': `var(--m${i % 8})`, '--warna-soft': `var(--m${i % 8}-soft)` }}
            >
              <span className={`nomor-modul ${status}`}>{status === 'selesai' ? '✓' : m.nomor}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: 'block' }}>{m.judul}</strong>
                <span className="kecil muted">{m.ringkas}</span>
              </span>
              <span style={{ textAlign: 'right' }}>
                <span className={`lencana ${status}`}>{LABEL_STATUS[status]}</span>
                {status === 'selesai' && (
                  <span style={{ display: 'block' }}>
                    <Bintang n={p.bintang} />
                  </span>
                )}
              </span>
            </Link>
          );
        })}

        {m7Selesai && tesAkhirBelum && (
          <div className="kartu" style={{ borderColor: 'var(--success)', borderWidth: 2 }}>
            <strong>Semua modul selesai! 🎉</strong>
            <p className="kecil">Sekarang kerjakan tes akhir untuk melihat perkembanganmu.</p>
            <Link className="tombol utama" to={`/tes/${tesAkhirBelum}`}>
              Kerjakan tes akhir
            </Link>
          </div>
        )}
      </div>
      <NavBawah />
    </main>
  );
}
