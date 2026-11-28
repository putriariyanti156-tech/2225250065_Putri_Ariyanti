import { describe, expect, it } from 'vitest';
import { adaDataPribadi, periksaHitungan, samarkanPribadi } from '../src/lib/tanya.js';

describe('Tanya AI: pemeriksa hitungan jawaban AI', () => {
  it('menerima hitungan yang benar (termasuk rantai & tanda minus asli)', () => {
    expect(periksaHitungan('Jadi 5 − (−3) = 5 + 3 = 8.')).toEqual([]);
    expect(periksaHitungan('Contoh: −4 × 3 = −12 dan 12 : (−4) = −3.')).toEqual([]);
    expect(periksaHitungan('Urutan: 2 + 3 × 4 = 14.')).toEqual([]);
    expect(periksaHitungan('Pakai tanda biasa: -7 + 10 = 3')).toEqual([]);
  });

  it('menandai hitungan yang keliru beserta jawaban seharusnya', () => {
    const k = periksaHitungan('Hasilnya −3 − 5 = 2, lalu 2 × (−3) = −6.');
    expect(k).toEqual([{ ditulis: '−3 − 5 = 2', seharusnya: '−3 − 5 = −8' }]);
    expect(periksaHitungan('2 + 3 × 4 = 20')[0].seharusnya).toBe('2 + 3 × 4 = 14');
  });

  it('mengabaikan teks yang bukan hitungan bulat', () => {
    expect(periksaHitungan('Suhu −3 °C naik 5 derajat.')).toEqual([]);
    expect(periksaHitungan('7 : 2 = 3')).toEqual([]); // bukan bilangan bulat: dilewati, tidak dinilai
  });
});

describe('Tanya AI: privasi', () => {
  it('menyamarkan email dan nomor HP', () => {
    const t = 'emailku anak@contoh.id, wa 081234567890';
    expect(adaDataPribadi(t)).toBe(true);
    expect(samarkanPribadi(t)).toBe('emailku [email], wa [nomor]');
    expect(adaDataPribadi('berapa 5 − 8?')).toBe(false);
  });
});
