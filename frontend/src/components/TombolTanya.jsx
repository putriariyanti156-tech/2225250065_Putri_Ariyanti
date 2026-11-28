import { useLocation } from 'react-router-dom';
import { aturPanelTanya, tanpaTanya } from '../lib/tanya.js';

/** Tombol 💬 di kepala halaman untuk membuka panel Tanya AI. Tidak muncul saat tes. */
export default function TombolTanya() {
  const { pathname } = useLocation();
  if (tanpaTanya(pathname)) return null;
  return (
    <button type="button" className="tombol-tanya" onClick={() => aturPanelTanya(true)} aria-label="Tanya AI tentang bagian ini">
      <span aria-hidden="true">💬</span>
      <span className="tombol-tanya-teks">Tanya</span>
    </button>
  );
}
