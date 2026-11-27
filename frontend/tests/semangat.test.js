import { describe, expect, it } from 'vitest';
import { KALIMAT_SEMANGAT, kalimatSemangat } from '../src/lib/semangat.js';

describe('Kalimat penyemangat', () => {
  it('singkat (≤ 8 kata) dan tidak kosong', () => {
    for (const k of KALIMAT_SEMANGAT) {
      expect(k.trim().length).toBeGreaterThan(0);
      expect(k.split(/\s+/).length, k).toBeLessThanOrEqual(8);
    }
  });

  it('tidak mengulang kalimat yang sama dua kali berturut-turut', () => {
    let sebelum = kalimatSemangat();
    for (let i = 0; i < 200; i++) {
      const kini = kalimatSemangat();
      expect(kini).not.toBe(sebelum);
      sebelum = kini;
    }
  });
});
