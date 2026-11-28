# CLAUDE.md

Panduan untuk Claude Code saat bekerja di repositori ini.

## Tentang Proyek

**Bilabul** (sebelumnya "BULAT") adalah aplikasi pembelajaran **Operasi Bilangan Bulat** untuk siswa SMP, memakai model pembelajaran **Rigorous Mathematical Thinking (RMT)** dengan prinsip **Cognitive Load Theory (CLT)**, dan bertujuan **menumbuhkembangkan literasi matematika** (kerangka PISA 2022 & AKM Numerasi). Berjalan di web (PWA) dan Android (Capacitor), dengan backend Python untuk sinkronisasi data dan dasbor guru. Ini adalah produk penelitian pengembangan (skripsi S1 Pendidikan Matematika), jadi **kebenaran matematika dan kesesuaian dengan desain instruksional lebih penting daripada fitur tambahan**.

Baca sebelum mengerjakan fitur:

- [PRD.md](PRD.md): fitur, prioritas (P0/P1/P2), kriteria penerimaan
- [docs/03-DESAIN-INSTRUKSIONAL.md](docs/03-DESAIN-INSTRUKSIONAL.md): prinsip CLT yang wajib dipatuhi
- [docs/04-KONTEN-DAN-BANK-SOAL.md](docs/04-KONTEN-DAN-BANK-SOAL.md): materi, soal, katalog miskonsepsi
- [docs/05-UI-UX-DESIGN.md](docs/05-UI-UX-DESIGN.md): warna, tipografi, komponen
- [docs/06-ARSITEKTUR-TEKNIS.md](docs/06-ARSITEKTUR-TEKNIS.md): stack, struktur folder, model data, API
- [docs/07-ROADMAP-DAN-TASKS.md](docs/07-ROADMAP-DAN-TASKS.md): urutan sprint & tugas
- [docs/09-LITERASI-MATEMATIKA.md](docs/09-LITERASI-MATEMATIKA.md): kerangka & bank stimulus literasi matematika
- [docs/10-RMT.md](docs/10-RMT.md): model RMT (Kinard & Kozulin, 2008) dan penerapannya (orientasi, fungsi kognitif, refleksi, Tanya AI sebagai mediator)

## Tech Stack

| Folder | Bahasa | Teknologi |
| -------- | -------- | ----------- |
| `frontend/` | **JavaScript** (ES2022, JSX), **bukan TypeScript** | React 18, Vite, CSS biasa dengan token warna di `src/styles.css`, React Router (HashRouter), Dexie (IndexedDB), vite-plugin-pwa, Vitest, puppeteer-core (uji klik di Chrome lokal) |
| `backend/` | **Python 3.11+** | FastAPI, Uvicorn (tanpa httptools), Pydantic v2, SQLAlchemy **2.0** (bukan 2.1, karena ekstensi C diblokir Smart App Control Windows), SQLite (dev) / PostgreSQL via psycopg (produksi), PyJWT, bcrypt, openpyxl, pytest + HTTPX, Ruff |
| `analisis/` | **Python 3.11+** | Fungsi statistik murni Python; SciPy untuk uji beda; pandas/matplotlib opsional |

Status implementasi (13 Nov 2026): seluruh fitur P0, sebagian besar P1 (F10 jelaskan kembali, F11 pemandu "Bima", F12 progres, F13 instrumen, F15 sinkron & dasbor guru, F19 cek kewajaran pada soal cerita, F20 satu model banyak cerita, F22 profil literasi). Belum: F14 mode proyeksi kelas, F21 buat soal sendiri (baru sebagai butir uraian LIT-E3), APK Capacitor (tidak diperlukan karena PWA bisa dipasang langsung). Tabel DB dibuat otomatis (`create_all`); tambahkan Alembic sebelum skema diubah di produksi.

Pembaruan 28 Nov 2026: model pembelajaran RMT (lihat docs/10-RMT.md), Tanya AI di setiap halaman siswa (lewat server, atau langsung dari browser dengan kunci Gemini/DeepSeek di perangkat), Petualangan Cerita (AI), teman belajar Bima/Sari, tampilan berwarna & opsi "Laut".

## Rilis & Distribusi

- **Repo utama**: `github.com/putriariyanti156-tech/2225250065_Putri_Ariyanti` (remote `asal-putri`, branch `main`). Push ke `main` otomatis menerbitkan ke GitHub Pages lewat `.github/workflows/pages.yml` (tanpa backend, jadi gabung kelas & dasbor guru tidak tersedia di sana).
- **Satu berkas offline**: `npm run build:offline` → `frontend/dist-offline/Bilabul.html` (mode `VITE_DEMO=1`, bisa dibuka lewat `file://` tanpa internet). Berkas yang sama dipakai untuk pratinjau artifact claude.ai.
- **Server lengkap** (Tanya AI lewat server, kelas, dasbor guru): Render + Neon sesuai `render.yaml` dan README.
- Aplikasi adalah PWA: setelah rilis, pengguna mungkin masih melihat versi lama dari cache; tutup semua tab lalu buka lagi (dua kali).

## Perintah

```bash
# Frontend (JavaScript)
cd frontend
npm run dev                # server pengembangan (http://localhost:5173)
npm run build              # build produksi ke dist/
npm run test               # Vitest (mesin matematika + validasi konten)
npm run validate:content   # cek semua kunci jawaban di src/content cocok dengan mesin matematika
node tests/e2e/smoke.mjs   # uji klik di Chrome; butuh server berjalan + akun guru uji (lihat komentar file)
python scripts/buat_ikon.py  # membuat ulang ikon PWA

# Backend (Python) — aktifkan venv dulu: .venv\Scripts\activate
cd backend
python -m uvicorn app.main:app --reload   # http://localhost:8000 (web) & /docs (API)
python -m app.cli buat-guru --email ... --nama ...
pytest
ruff check . && ruff format .

# Analisis (Python)
cd analisis
pytest
jupyter lab
```

> Perintah di atas adalah target; buat skrip `package.json`, `requirements.txt`, dan `pyproject.toml` yang sesuai saat inisialisasi proyek.

## Pembagian Tanggung Jawab (penting)

- **Semua logika belajar berjalan di frontend (JavaScript)**: mesin matematika, umpan balik, adaptif, penilaian soal objektif. Aplikasi harus tetap berfungsi penuh **tanpa internet dan tanpa backend**.
- **Backend Python hanya untuk**: login guru, kelas & kode kelas, menerima sinkronisasi data, dasbor ringkasan, penilaian rubrik uraian, ekspor CSV/XLSX.
- **AI DeepSeek (opsional)**: backend meneruskan permintaan "Petualangan Cerita" (`/api/ai/cerita`, `app/ai.py`) ke DeepSeek dengan `DEEPSEEK_API_KEY` dari `.env`. AI hanya menarasikan soal; bilangan & jawaban dari mesin matematika frontend (`src/lib/cerita.js`), yang juga memeriksa balasan AI dan memakai cerita bawaan bila offline/gagal. Hanya untuk siswa yang sudah bergabung ke kelas; tidak ada identitas siswa yang dikirim ke DeepSeek. Kunci API tidak boleh ada di frontend.
- **Tanya AI** (`/api/ai/tanya`, `components/PanelTanya.jsx`, `lib/tanya.js`): tombol 💬 di kepala setiap halaman siswa (disembunyikan di `/tes`, `/mulai`, `/guru`). Konteks bagian yang dibuka dikirim lewat `useKonteksTanya(teks, tingkat)`; untuk soal yang belum dijawab, AI diminta memberi petunjuk, bukan jawaban akhir. Setiap hitungan `a op b = c` di jawaban AI diperiksa `periksaHitungan()` dengan mesin matematika. Email/nomor HP disamarkan; pertanyaan tidak disimpan. Lewat server: hanya siswa yang sudah bergabung ke kelas (atau guru), dibatasi 8/menit & 60/hari per pengguna.
  - **Mode tanpa server** (disetujui pemilik proyek, Nov 2026): pemilik perangkat menempel kunci AI sendiri di Pengaturan (`components/KunciAi.jsx`). Kunci disimpan di `localStorage` perangkat itu saja dan dipanggil langsung dari browser. Jenis kunci dikenali dari awalannya (`jenisKunciAi`): `AQ.`/`AIza` = Google Gemini (gratis, endpoint kompatibel OpenAI, Flash-Lite didahulukan karena paling cepat, model yang terakhir berhasil diingat, model lain dicoba saat 404/429/503), `sk-` = DeepSeek (berbayar). Kunci **tidak boleh** ditulis di kode atau di-commit.
  - Prompt mediator RMT ada di dua tempat yang harus sama: `PROMPT_TANYA` di `backend/app/ai.py` dan `frontend/src/lib/tanya.js`.
  - Jawaban AI selalu dirapikan `rapikanTeksAi()` (tanpa LaTeX/`$`/Markdown; × untuk kali, : untuk bagi, − U+2212) dan pesan galat asli dari API ditampilkan agar mudah didiagnosis.
- **RMT** (`lib/rmt.js`, `components/RMT.jsx`): tahap Orientasi (Fase I), label fase, chip fungsi kognitif di latihan, refleksi RMT sebelum skala beban (kejadian `refleksi_rmt`). Teks pedagogi RMT ada di `lib/rmt.js`, bukan di `src/content/`. Tanya AI berperan sebagai mediator RMT (`PROMPT_TANYA`).
- **Jangan menduplikasi mesin matematika di Python.** Sumber kebenaran perhitungan ada di `frontend/src/lib/math/`.
- **Analisis statistik penelitian** ditulis di `analisis/` (Python), bukan di backend maupun frontend.

## Aturan Wajib

### Kebenaran matematika

- Semua logika hitung ada di `frontend/src/lib/math/`. **Jangan** menghitung jawaban dengan `eval()` atau `new Function()`.
- Presedensi: kurung → × dan : (setara, kiri ke kanan) → + dan − (setara, kiri ke kanan). Jangan menerapkan "kali sebelum bagi" atau "tambah sebelum kurang" secara kaku.
- Hanya bilangan bulat. Konten yang menghasilkan pecahan atau pembagian dengan nol harus ditolak oleh validator.
- Setiap perubahan pada `lib/math/` atau `src/content/` **harus** lulus unit test dan `validate:content`.
- Jangan mengubah jawaban, soal, atau teks materi di `src/content/` tanpa diminta, karena konten divalidasi ahli materi.

### Prinsip Cognitive Load (jangan dilanggar)

> **Penyesuaian CLT (disetujui pemilik proyek, 28 Nov 2026):** aplikasi kini bertampilan 3D dan memiliki unsur permainan. Prinsip di bawah tetap dipegang untuk **isi** materi (satu ide per kartu, tanpa auto-advance, penjelasan dekat visual, petunjuk berjenjang), sedangkan **gaya tampilan** boleh 3D: kartu/tombol/pilihan bertepi tebal dengan bayangan dan efek tekan (`styles.css` bagian "Tampilan 3D seluruh aplikasi"), serta adegan 3D sungguhan (three.js) di Balap Laut. Tes (pretest/posttest) tetap tanpa musik, suara, dan animasi tambahan.

- **Satu ide per kartu**, teks kartu ±40 kata maksimum, tanpa scroll di layar 360×640.
- **Tidak ada auto-play/auto-advance.** Semua langkah maju lewat tombol siswa.
- **Tidak ada elemen dekoratif** (animasi, ilustrasi, suara) yang tidak menjelaskan materi.
  - Pengecualian yang disetujui pemilik proyek (Nov 2026), semuanya hanya sebagai **umpan balik** setelah siswa bertindak: bunyi benar/salah (`lib/suara.js`, bisa dimatikan di Pengaturan, **tidak** dipakai di tes), reaksi teman belajar Bima/Sari (`components/TemanBelajar.jsx`, dipilih siswa di `lib/tokoh.js`; sekali gerak, tidak berulang), animasi bermakna di `styles.css`, dan kalimat penyemangat saat jawaban salah (`lib/semangat.js`, prop `semangat` pada `Umpan`; jangan untuk pesan galat/tes). Hiasan murni hanya ada di tampilan opsional "Laut" (`data-tampilan="laut"`, dipilih siswa di Pengaturan; bawaan tetap "Biasa", hiasannya statis). Semua gerak mengikuti `prefers-reduced-motion`.
  - **Game Laut / Balap Laut** (`/game`, `pages/GameLaut.jsx`, `lib/gameLaut.js`, disetujui pemilik proyek 28 Nov 2026): menu terpisah di Beranda, **di luar** modul dan tes. Siswa memilih skin hewan laut (`lib/skin.js`, `components/HewanLaut.jsx`, disimpan di pengaturan perangkat), lalu balapan melawan 2 hewan lain: jawaban benar maju 1 langkah, 3 benar beruntun turbo 2 langkah, bergiliran per soal tanpa batas waktu (satu-satunya hitungan otomatis adalah hitung mundur start 3-2-1-MULAI sebelum soal pertama). **Pemenang = total poin** (`hasilAkhir`): benar +10, bonus beruntun +5 per jawaban beruntun (maks. +15), lawan +10 tiap maju, bonus finis 30/20/10 menurut posisi lintasan. Latar laut beranimasi (hewan berenang, rumput laut bergoyang, gelembung, sinar) hanya di halaman ini dan dimatikan oleh `prefers-reduced-motion`. Soal & jawaban dari mesin matematika. Musik (`lib/musik.js`, Web Audio tanpa berkas) dengan 4 pilihan lagu (Ceria, Petualangan, Santai, Pantai; disimpan di `laguGame`) **hanya** di halaman ini, bisa dimatikan (`musikGame`), tidak pernah di modul/tes.
- Penjelasan diletakkan **dekat** dengan ekspresi/visual yang dijelaskan (hindari *split attention*).
- Kunci jawaban tidak ditampilkan sebelum siswa mencoba minimal sekali; petunjuk berjenjang dulu.
- Gamifikasi minimal: progres & bintang saja, tanpa papan peringkat.
- **Batas soal** (`lib/batasSoal.js`, `MAKS_SOAL = 10`): latihan tiap modul, satu sesi Petualangan Cerita, dan satu Balap Laut masing-masing paling banyak 10 soal. Balap Laut berakhir saat ada yang finis atau soal ke-10, pemenang tetap dari total poin.

### Literasi matematika

- Setiap butir literasi wajib memiliki `indikator` (LM1–LM4), `konteks` (personal / sosial-budaya / saintifik), dan `levelAkm`.
- Soal literasi muncul **setelah** latihan prosedural dalam modul yang sama.
- Stimulus tetap dapat dilihat saat siswa menjawab (panel yang bisa diciutkan), bukan di halaman terpisah.
- Stimulus pendek: teks per kalimat, tabel maks. ±5 baris data. Data rekaan ditandai `dataIlustratif: true`.
- Jawaban numerik pada soal konteks diikuti tafsir makna (mis. "−3 m berarti 3 m di bawah permukaan laut").
- Jawaban uraian **tidak dinilai otomatis**: simpan teksnya untuk dinilai guru/peneliti dengan rubrik di dasbor.

### Tampilan & aksesibilitas

- Gunakan token warna CSS (`var(--primary)` dst.) dari `frontend/src/styles.css` (lihat dokumen 05); jangan menulis warna hex langsung di komponen.
- Kontras teks ≥ 4,5:1; area sentuh ≥ 44×44 px; huruf dasar ≥ 16 px.
- Benar/salah selalu memakai ikon + teks, bukan warna saja.
- Positif = biru, negatif = oranye di garis bilangan; tanda +/− tetap selalu ditulis.
- Tampilkan minus sebagai `−` (U+2212) dan kali sebagai `×` (U+00D7) melalui `lib/math/format.js`; pembagian memakai `:`.
- Hormati `prefers-reduced-motion`.
- Huruf aplikasi Atkinson Hyperlegible (angka 0 bergaris, disengaja agar tidak tertukar dengan O). Pengecualian: gelembung Tanya AI (`.gelembung`) memakai huruf sistem atas permintaan pemilik proyek.

### Bahasa

- Semua teks UI dalam **Bahasa Indonesia** yang ramah dan singkat (≤ 15 kata per kalimat), sapaan "kamu".
- Istilah konsisten: "bilangan negatif", "bilangan positif", "tanda kurung", "urutan operasi".
- Nama domain boleh Bahasa Indonesia (`garisBilangan`, `langkahPengerjaan`, `hasil_tes`); istilah teknis umum tetap Inggris (`store`, `props`, `router`, `session`).

### Privasi (pengguna anak di bawah umur)

- Jangan menambahkan analitik pihak ketiga, iklan, login sosial, atau izin kamera/lokasi/kontak.
- Jangan menyimpan nama asli siswa, baik di perangkat maupun server; identitas hanya kode siswa dalam kelas.
- Data dikirim ke server **hanya** setelah siswa bergabung ke kelas dan menyetujui pernyataan persetujuan.
- Rahasia (`SECRET_KEY`, `DATABASE_URL`) hanya lewat `.env`; jangan di-commit. `analisis/data/` masuk `.gitignore`.

### Kinerja

- Target HP Android RAM 2 GB. Hindari pustaka berat. Visual pakai SVG.
  - Pengecualian: **three.js** (`components/Adegan3D.jsx`, `lib/hewan3d.js`) hanya untuk Balap Laut, dimuat terpisah (`React.lazy`, ±126 KB gzip) saat game dibuka, render daya rendah, berhenti saat tab tersembunyi, dan kembali ke lintasan SVG 2D bila WebGL tidak tersedia.
- Semua aset (font, ikon) dibundel lokal agar bekerja offline.

## Konvensi Kode

### JavaScript (frontend)

- File komponen `.jsx`, logika `.js`. **Jangan** menambahkan TypeScript.
- Komponen fungsional + hooks; komponen di `src/components/`, halaman di `src/pages/`.
- Dokumentasikan bentuk data domain dengan **JSDoc** (`@typedef`, `@param`, `@returns`); aktifkan `checkJs` di `jsconfig.json`.
- Konten JSON divalidasi oleh `tests/konten.test.js`; data dari API divalidasi oleh Pydantic di backend.
- ES modules (`import`/`export`), `const`/`let` (tanpa `var`), async/await.

### Python (backend & analisis)

- Ikuti PEP 8; format & lint dengan **Ruff**. Gunakan *type hints* di semua fungsi.
- Backend: router tipis, logika di `services/`; request/response selalu lewat model **Pydantic**; akses DB lewat SQLAlchemy (tanpa SQL mentah kecuali untuk ekspor yang sudah diuji).
- Setiap perubahan skema DB disertai migrasi Alembic.
- Endpoint sinkronisasi harus **idempoten** (berdasarkan UUID dari perangkat).
- Guru hanya boleh mengakses kelas miliknya; uji hal ini di pytest.
- Analisis: fungsi statistik murni (input DataFrame/list → output angka) dan diuji dengan data contoh yang hasilnya diketahui.

### Umum

- Komit kecil dan deskriptif; sebutkan ID fitur PRD (mis. `feat(F06): sorot bagian aktif pada operasi campuran`, `feat(F15): endpoint ringkasan kelas`).

## Saat Ragu

- Jika permintaan bertentangan dengan prinsip CLT, PRD, atau pembagian tanggung jawab frontend/backend di atas, jelaskan konfliknya dan tanyakan dulu.
- Jika menemukan jawaban/konten yang tampak salah secara matematika, laporkan dan jangan diperbaiki diam-diam.
- Prioritaskan fitur **P0** sebelum P1/P2.
