/**
 * Skin pemain Game Laut: hewan laut pilihan siswa di perangkatnya.
 * Disimpan di pengaturan perangkat (bukan identitas siswa).
 */
import { useSyncExternalStore } from 'react';
import { simpanPengaturan } from './db.js';

/** @typedef {'gurita'|'penyu'|'badut'|'lumba'|'kepiting'|'paus'|'anjingLaut'|'cumi'|'udang'} IdSkin */

/** @type {Record<IdSkin, {nama:string}>} */
export const SKIN = {
  gurita: { nama: 'Gurita' },
  penyu: { nama: 'Penyu' },
  badut: { nama: 'Ikan Badut' },
  lumba: { nama: 'Lumba-lumba' },
  kepiting: { nama: 'Kepiting' },
  paus: { nama: 'Paus' },
  anjingLaut: { nama: 'Anjing Laut' },
  cumi: { nama: 'Cumi-cumi' },
  udang: { nama: 'Udang' },
};

/** @type {IdSkin|''} */
let aktif = '';
const pendengar = new Set();

/** @param {string|undefined} id */
export function muatSkin(id) {
  const baru = id && Object.hasOwn(SKIN, id) ? /** @type {IdSkin} */ (id) : '';
  if (baru === aktif) return;
  aktif = baru;
  pendengar.forEach((f) => f());
}

/** @param {IdSkin} id */
export async function gantiSkin(id) {
  muatSkin(id);
  await simpanPengaturan({ skin: id });
}

/** @returns {IdSkin|''} */
export function useSkin() {
  return useSyncExternalStore(
    (f) => {
      pendengar.add(f);
      return () => pendengar.delete(f);
    },
    () => aktif,
  );
}
