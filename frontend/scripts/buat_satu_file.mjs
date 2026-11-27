/**
 * Membuat Bilabul sebagai SATU berkas HTML yang bisa dibuka di Chrome TANPA internet
 * (klik dua kali, atau kirim lewat flashdisk/WhatsApp).
 *
 * Jalankan dari folder frontend:  npm run build:offline
 * Hasil: frontend/dist-offline/Bilabul.html
 *
 * Memakai mode pratinjau (VITE_DEMO=1): fitur yang butuh server (gabung kelas,
 * dasbor guru, cerita AI) disembunyikan; kemajuan tersimpan di browser perangkat itu.
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = join(dirname(fileURLToPath(import.meta.url)), '..');
const sementara = join(akar, 'dist-offline', '_build');

execSync(`npx vite build --outDir "${sementara}" --emptyOutDir`, {
  cwd: akar,
  stdio: 'inherit',
  env: { ...process.env, VITE_DEMO: '1', SATU_FILE: '1' },
});

const aset = join(sementara, 'assets');
const berkas = readdirSync(aset);
const js = berkas.filter((f) => f.endsWith('.js'));
const css = berkas.filter((f) => f.endsWith('.css'));
if (js.length !== 1 || css.length !== 1) throw new Error(`Harus tepat 1 JS & 1 CSS, ditemukan: ${berkas.join(', ')}`);

const favicon = `data:image/svg+xml;base64,${readFileSync(join(akar, 'public', 'favicon.svg')).toString('base64')}`;
const isiCss = readFileSync(join(aset, css[0]), 'utf8');
// "</script" di dalam kode akan menutup tag lebih awal; amankan.
const isiJs = readFileSync(join(aset, js[0]), 'utf8').replaceAll('</script', '<\\/script').replaceAll('./favicon.svg', favicon);

const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#6D28D9">
<meta name="description" content="Bilabul — belajar operasi bilangan bulat. Versi offline satu berkas.">
<title>Bilabul — Belajar Operasi Bilangan Bulat</title>
<link rel="icon" href="${favicon}">
<style>${isiCss}</style>
</head>
<body>
<div id="root"></div>
<noscript>Aktifkan JavaScript untuk memakai aplikasi Bilabul.</noscript>
<script type="module">${isiJs}</script>
</body>
</html>
`;

const keluaran = join(akar, 'dist-offline', 'Bilabul.html');
writeFileSync(keluaran, html);
rmSync(sementara, { recursive: true, force: true });
console.log(`\nSelesai: ${keluaran} (${(html.length / 1024).toFixed(0)} KB)`);
