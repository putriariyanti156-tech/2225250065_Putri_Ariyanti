import { describe, expect, it } from 'vitest';
import { JUMLAH_RONDE, POSISI_MAKS, POSISI_MIN, bintangGame, buatRonde } from '../src/lib/gameLaut.js';
import { hitungEkspresi } from '../src/lib/math/parser.js';
import { SKIN } from '../src/lib/skin.js';

describe('Game Laut', () => {
  it('setiap ronde benar menurut mesin matematika, dalam batas laut, dan punya 4 pilihan unik', () => {
    let posisi = 0;
    for (let i = 0; i < 500; i++) {
      const r = buatRonde(posisi);
      expect(r.jawaban).toBe(hitungEkspresi(r.ekspresi));
      expect(r.jawaban).not.toBe(posisi);
      expect(r.jawaban).toBeLessThanOrEqual(POSISI_MAKS);
      expect(r.jawaban).toBeGreaterThanOrEqual(POSISI_MIN);
      expect(r.pilihan).toHaveLength(4);
      expect(new Set(r.pilihan).size).toBe(4);
      expect(r.pilihan).toContain(r.jawaban);
      expect(r.ekspresi).not.toMatch(/-/); // minus asli U+2212
      expect(r.makna).toMatch(/^(Naik|Turun) \d+ m/);
      posisi = r.jawaban;
    }
  });

  it('bilangan negatif di tengah ekspresi diberi kurung', () => {
    const rng = (() => {
      const deret = [0.1, 0.9, 0.1, 0.5, 0.5, 0.5, 0.5];
      let i = 0;
      return () => deret[i++ % deret.length];
    })();
    const r = buatRonde(2, rng);
    expect(r.ekspresi).toMatch(/\(−\d\)$/);
  });

  it('bintang dan daftar skin', () => {
    expect(JUMLAH_RONDE).toBe(10);
    expect([bintangGame(10), bintangGame(6), bintangGame(2)]).toEqual([3, 2, 1]);
    expect(Object.keys(SKIN)).toHaveLength(9);
  });
});

import { GARIS_FINIS, buatSoalBalap, langkahLawan, langkahPemain, peringkat, pilihLawan } from '../src/lib/gameLaut.js';

describe('Game Laut mode balapan', () => {
  it('soal balapan benar menurut mesin matematika', () => {
    for (let i = 0; i < 300; i++) {
      const r = buatSoalBalap();
      expect(r.jawaban).toBe(hitungEkspresi(r.ekspresi));
      expect(r.pilihan).toContain(r.jawaban);
    }
  });
  it('aturan langkah, lawan, dan peringkat', () => {
    expect([langkahPemain(false, 0), langkahPemain(true, 1), langkahPemain(true, 3)]).toEqual([0, 1, 2]);
    expect(langkahLawan(() => 0.5)).toEqual([1, 0]);
    expect(peringkat(8, [5, 7])).toBe(1);
    expect(peringkat(6, [8, 7])).toBe(3);
    expect(peringkat(8, [8, 2])).toBe(1);
    expect(pilihLawan('penyu', Object.keys(SKIN))).toEqual(['gurita', 'badut']);
    expect(GARIS_FINIS).toBe(8);
  });
});

import { hasilAkhir, poinJawaban } from '../src/lib/gameLaut.js';

describe('Game Laut sistem poin', () => {
  it('poin jawaban dengan bonus beruntun', () => {
    expect([poinJawaban(false, 0), poinJawaban(true, 1), poinJawaban(true, 2), poinJawaban(true, 4), poinJawaban(true, 9)]).toEqual([0, 10, 15, 25, 25]);
  });
  it('pemenang ditentukan total poin termasuk bonus finis', () => {
    const h = hasilAkhir([
      { id: 'penyu', poin: 60, langkah: 7, pemain: true },
      { id: 'gurita', poin: 80, langkah: 8 },
      { id: 'badut', poin: 50, langkah: 5 },
    ]);
    expect(h.map((p) => [p.id, p.bonus, p.total, p.juara])).toEqual([
      ['gurita', 30, 110, 1],
      ['penyu', 20, 80, 2],
      ['badut', 10, 60, 3],
    ]);
    const seri = hasilAkhir([
      { id: 'a', poin: 70, langkah: 8 },
      { id: 'saya', poin: 70, langkah: 8, pemain: true },
    ]);
    expect(seri[0].id).toBe('saya');
  });
});

import { MAKS_SOAL } from '../src/lib/batasSoal.js';
import { MAKS_SOAL_BALAP } from '../src/lib/gameLaut.js';
import { MODUL } from '../src/lib/konten.js';

describe('batas 10 soal', () => {
  it('modul, cerita, dan balapan dibatasi 10 soal', () => {
    expect(MAKS_SOAL).toBe(10);
    expect(MAKS_SOAL_BALAP).toBe(10);
    for (const m of MODUL) expect(m.latihan.length, m.id).toBeLessThanOrEqual(MAKS_SOAL);
  });
});

import { LAGU } from '../src/lib/musik.js';

describe('pilihan musik Game Laut', () => {
  it('ada 4 lagu dengan pola birama yang lengkap', () => {
    expect(Object.keys(LAGU)).toEqual(['ceria', 'petualangan', 'santai', 'pantai']);
    for (const l of Object.values(LAGU)) {
      expect(l.bas).toHaveLength(4);
      expect(l.akor.every((a) => a.length === 4)).toBe(true);
      expect(l.melodi.every((m) => m.length === 8)).toBe(true);
      expect(l.ketukan).toBeGreaterThan(0.15);
    }
  });
});
