import TemanBelajar from './TemanBelajar.jsx';
import { TOKOH, gantiTokoh, useTokoh } from '../lib/tokoh.js';

/** Pilihan teman belajar: Bima atau Sari. Dipakai di layar sambutan & Pengaturan. */
export default function PilihTeman() {
  const { id } = useTokoh();
  return (
    <div role="group" aria-label="Pilih teman belajarmu">
      <p className="kecil muted" style={{ margin: '0 0 6px' }}>
        Pilih teman belajarmu:
      </p>
      <div className="kisi-tema">
        {Object.entries(TOKOH).map(([kunci, t]) => (
          <button
            key={kunci}
            type="button"
            className="ubin-tema"
            aria-pressed={id === kunci}
            style={id === kunci ? { borderColor: 'var(--primary)', background: 'var(--primary-soft)' } : {}}
            onClick={() => gantiTokoh(kunci)}
          >
            <TemanBelajar tokoh={kunci} suasana={id === kunci ? 'senang' : 'senyum'} ukuran={56} />
            {t.nama}
          </button>
        ))}
      </div>
    </div>
  );
}
