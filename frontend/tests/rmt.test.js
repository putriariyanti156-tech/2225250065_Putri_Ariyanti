import { describe, expect, it } from 'vitest';
import { FASE_TAHAP, FUNGSI_KOGNITIF, PERTANYAAN_RMT, RENCANA_MODUL, rencanaModul } from '../src/lib/rmt.js';
import { MODUL } from '../src/lib/konten.js';

const kata = (t) => t.trim().split(/\s+/).length;

describe('lapisan RMT', () => {
  it('setiap modul punya rencana RMT dengan fungsi kognitif yang dikenal', () => {
    for (const m of MODUL) {
      const r = rencanaModul(m.id);
      expect(r, m.id).not.toBeNull();
      expect(r.fungsi.length).toBeGreaterThanOrEqual(2);
      for (const f of r.daftarFungsi) expect(f.nama, `${m.id}:${f.kunci}`).toBeTruthy();
    }
    expect(Object.keys(RENCANA_MODUL).sort()).toEqual(MODUL.map((m) => m.id).sort());
  });

  it('teks pedagogi singkat (≤ 15 kata per kalimat)', () => {
    const semua = [
      ...Object.values(FUNGSI_KOGNITIF).map((f) => f.arti),
      ...Object.values(RENCANA_MODUL).flatMap((r) => [r.alat, r.makna, r.transendensi]),
      ...PERTANYAAN_RMT,
    ];
    for (const t of semua) for (const k of t.split(/[.!?]\s/)) expect(kata(k), t).toBeLessThanOrEqual(15);
  });

  it('teks memakai tanda minus U+2212, bukan tanda hubung', () => {
    const semua = Object.values(RENCANA_MODUL).map((r) => r.alat).join(' ');
    expect(semua).not.toMatch(/\s-\s|\(-/);
  });

  it('semua tahap modul punya fase RMT', () => {
    for (const t of ['orientasi', 'kartu', 'contoh', 'latihan', 'jelaskan', 'literasi', 'refleksi']) expect(FASE_TAHAP[t]).toBeTruthy();
  });
});
