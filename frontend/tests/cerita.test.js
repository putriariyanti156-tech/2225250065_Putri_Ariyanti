import { describe, expect, it } from 'vitest';
import { BAWAAN, LEVEL, TEMA, buatSoal, ceritaAiLayak } from '../src/lib/cerita.js';
import { hitungEkspresi } from '../src/lib/math/parser.js';

const angka = (t) => (t.match(/\d+/g) || []).map(Number);

describe('Petualangan Cerita', () => {
  it('soal acak selalu bilangan bulat dan cocok dengan mesin matematika', () => {
    for (const l of LEVEL) {
      for (let i = 0; i < 300; i++) {
        const s = buatSoal(l.id);
        expect(Number.isInteger(s.jawaban)).toBe(true);
        expect(hitungEkspresi(s.model)).toBe(s.jawaban);
        if (l.id === 'tambahKurang') expect(['+', '−']).toContain(s.operasi);
        if (l.id === 'kaliBagi') expect(['×', ':']).toContain(s.operasi);
      }
    }
  });

  it('setiap tema punya minimal satu cerita untuk tiap operasi', () => {
    for (const t of TEMA) for (const op of ['+', '−', '×', ':']) expect(BAWAAN[t.id][op].length).toBeGreaterThan(0);
  });

  it('semua versi cerita bawaan memuat bilangan soal, singkat, dan tafsir memuat jawaban', () => {
    for (const t of TEMA) {
      for (let i = 0; i < 400; i++) {
        const s = buatSoal('campuran');
        for (const buat of BAWAAN[t.id][s.operasi]) {
          const n = buat(s.a, s.b, s.jawaban);
          const teks = `${t.id} ${s.model}: ${n.cerita}`;
          expect(angka(n.cerita), teks).toContain(Math.abs(s.a));
          expect(angka(n.cerita), teks).toContain(Math.abs(s.b));
          expect(angka(n.tafsir), teks).toContain(Math.abs(s.jawaban));
          expect(n.cerita.split(/\s+/).length, teks).toBeLessThanOrEqual(40);
          expect(n.pertanyaan.split(/\s+/).length, teks).toBeLessThanOrEqual(15);
          expect(n.cerita + n.pertanyaan + n.tafsir, teks).not.toMatch(/undefined|NaN/);
        }
      }
    }
  });

  it('cerita AI ditolak bila bocor jawaban atau bilangan hilang', () => {
    const s = { operasi: '+', a: -3, b: 5, jawaban: 2, model: '−3 + 5' };
    const baik = { cerita: 'Suhu pagi −3°C. Siang naik 5°C.', pertanyaan: 'Berapa suhu siang?', tafsir: 'Suhu siang 2°C.' };
    expect(ceritaAiLayak(baik, s)).toBe(true);
    expect(ceritaAiLayak({ ...baik, pertanyaan: 'Apakah suhunya jadi 2°C?' }, s)).toBe(false);
    expect(ceritaAiLayak({ ...baik, cerita: 'Suhu pagi dingin. Siang naik 5°C.' }, s)).toBe(false);
    expect(ceritaAiLayak({ ...baik, tafsir: 'Suhunya naik.' }, s)).toBe(false);
    expect(ceritaAiLayak(null, s)).toBe(false);
  });
});
