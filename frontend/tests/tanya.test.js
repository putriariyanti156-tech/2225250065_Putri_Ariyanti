import { describe, expect, it } from 'vitest';
import { adaDataPribadi, periksaHitungan, rapikanTeksAi, samarkanPribadi } from '../src/lib/tanya.js';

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

describe('Tanya AI dengan kunci di perangkat', () => {
  it('memanggil DeepSeek langsung, menyamarkan data pribadi, dan memakai prompt RMT', async () => {
    const simpanan = {};
    globalThis.localStorage = { getItem: (k) => simpanan[k] ?? null, setItem: (k, v) => (simpanan[k] = v), removeItem: (k) => delete simpanan[k] };
    const { aturKunciAi, kirimTanya } = await import('../src/lib/tanya.js');
    let dikirim;
    globalThis.fetch = async (url, opsi) => {
      dikirim = { url, opsi, body: JSON.parse(opsi.body) };
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '**Kamu** sedang membandingkan.' } }] }) };
    };
    aturKunciAi(' sk-uji123 ');
    const jawab = await kirimTanya('email aku a@b.com', 'Lab', []);
    expect(jawab).toBe('Kamu sedang membandingkan.');
    expect(dikirim.url).toBe('https://api.deepseek.com/chat/completions');
    expect(dikirim.opsi.headers.Authorization).toBe('Bearer sk-uji123');
    expect(dikirim.body.messages[0].content).toContain('Rigorous Mathematical Thinking');
    expect(dikirim.body.messages.at(-1).content).toContain('[email]');
    globalThis.fetch = async () => ({ ok: false, status: 400, text: async () => '[{"error":{"code":400,"message":"Please pass a valid API key"}}]' });
    await expect(kirimTanya('halo', '', [])).rejects.toThrow('Please pass a valid API key');
    aturKunciAi(' AIza Uji123\u200B\n');
    expect(globalThis.localStorage.getItem('bilabul_kunci_deepseek')).toBe('AIzaUji123');
    globalThis.fetch = async (url, opsi) => {
      dikirim = { url, body: JSON.parse(opsi.body) };
      dicoba.push(dikirim.body.model);
      if (dikirim.body.model === 'gemini-flash-lite-latest') return { ok: false, status: 404, text: async () => '' };
      if (dikirim.body.model === 'gemini-2.5-flash-lite' && globalThis.__penuh) return { ok: false, status: 503, text: async () => '{"error":{"message":"high demand"}}' };
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'Coba lihat garis bilangan.' } }] }) };
    };
    let dicoba = [];
    expect(await kirimTanya('halo', '', [])).toBe('Coba lihat garis bilangan.');
    expect(dikirim.url).toContain('generativelanguage.googleapis.com');
    expect(dicoba).toEqual(['gemini-flash-lite-latest', 'gemini-2.5-flash-lite']);
    // model yang berhasil diingat: pertanyaan berikutnya langsung ke sana
    dicoba = [];
    await kirimTanya('lagi', '', []);
    expect(dicoba).toEqual(['gemini-2.5-flash-lite']);
    // model itu penuh → pindah ke model berikutnya
    globalThis.__penuh = true;
    aturKunciAi('AQ.Ab8Uji-NTg');
    dicoba = [];
    expect(await kirimTanya('halo', '', [])).toBe('Coba lihat garis bilangan.');
    expect(dicoba).toEqual(['gemini-2.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-flash-latest']);
    delete globalThis.__penuh;
    aturKunciAi('');
    delete globalThis.localStorage;
  });
});

describe('rapikanTeksAi', () => {
  it('menghapus LaTeX dan $ serta memakai tanda × dan −', () => {
    expect(rapikanTeksAi('Hasil dari $6 - 9$ adalah $-3$.')).toBe('Hasil dari 6 − 9 adalah −3.');
    expect(rapikanTeksAi('maka $-5 \\times 2$ = $-10$')).toBe('maka −5 × 2 = −10');
    expect(rapikanTeksAi('**Bagus!** \\(12 \\div 3 = 4\\)')).toBe('Bagus! 12 : 3 = 4');
    expect(rapikanTeksAi('Uang Rp6.000 dan tahun 2026-2027')).toBe('Uang Rp6.000 dan tahun 2026-2027');
  });
});
