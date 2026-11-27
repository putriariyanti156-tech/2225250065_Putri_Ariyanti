/**
 * Teman belajar yang dipilih siswa: Bima (siswa laki-laki) atau Sari (siswa perempuan).
 * Disimpan di pengaturan perangkat; semua komponen ikut berganti lewat useTokoh().
 */
import { useSyncExternalStore } from 'react';
import { simpanPengaturan } from './db.js';

/** @typedef {'bima'|'sari'} IdTokoh */

/** @type {Record<IdTokoh, {nama:string}>} */
export const TOKOH = {
  bima: { nama: 'Bima' },
  sari: { nama: 'Sari' },
};

/** @type {IdTokoh} */
let aktif = 'bima';
const pendengar = new Set();

/** Dipanggil saat aplikasi memuat pengaturan. @param {string|undefined} id */
export function muatTokoh(id) {
  const baru = id && Object.hasOwn(TOKOH, id) ? /** @type {IdTokoh} */ (id) : 'bima';
  if (baru === aktif) return;
  aktif = baru;
  pendengar.forEach((f) => f());
}

/** Mengganti teman belajar dan menyimpannya. @param {IdTokoh} id */
export async function gantiTokoh(id) {
  muatTokoh(id);
  await simpanPengaturan({ tokoh: id });
}

/** @returns {{id:IdTokoh, nama:string}} */
export function useTokoh() {
  const id = useSyncExternalStore(
    (f) => {
      pendengar.add(f);
      return () => pendengar.delete(f);
    },
    () => aktif,
  );
  return { id, nama: TOKOH[id].nama };
}
