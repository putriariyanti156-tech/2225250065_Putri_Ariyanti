# 10. Model Pembelajaran Rigorous Mathematical Thinking (RMT)

Sumber: Kinard, J. T., & Kozulin, A. (2008). *Rigorous Mathematical Thinking: Conceptual Formation in the Mathematics Classroom*. Cambridge University Press. (Ringkasan di bawah ditulis ulang; buku tidak disalin ke repositori karena berhak cipta.)

## Ringkasan teori

| Konsep RMT | Isi singkat | Bab |
|---|---|---|
| Alat psikologis (Vygotsky) | Simbol, tabel, garis bilangan, bahasa matematika dipakai sebagai **alat berpikir**, bukan sekadar isi materi. Alat eksternal diinternalisasi menjadi alat batin. | 3, 5 |
| Pengalaman belajar termediasi (Feuerstein) | Interaksi bermutu memenuhi tiga kriteria: **intensionalitas/resiprositas**, **transendensi** (membawa ide ke situasi lain), **mediasi makna** (alasan mengapa). Ditambah **rasa mampu**. | 4 |
| Fungsi kognitif | Tindakan berpikir yang disadari, punya **nama, arti, dan tindakan**. Tiga tingkat: umum (membandingkan, melabeli, menyandi), kuantitatif (menjaga ketetapan, mengurai-menyatukan, teliti), logis matematis (bukti logis, merumuskan masalah, berpikir hipotetis, induktif-deduktif). | 4 (Tabel 4.1) |
| Aktivitas belajar | Analisis tugas → perencanaan → **refleksi** dan evaluasi diri. | 3 |
| Proses RMT | **Fase I** pengembangan kognitif · **Fase II** konten sebagai proses (konsep dari pengalaman sehari-hari, pola, alat khas matematika) · **Fase III** praktik konstruksi konsep. | 5 |
| Rigor | Fokus tajam, definisi jelas, presisi, bukti logis, tekun menghadapi tantangan. | 1 |

Hal yang langsung relevan untuk bilangan bulat (Bab 1): m − h = m + (−h), −(−p) = p, dan garis bilangan sebagai alat untuk membandingkan dan membentuk hubungan antarbilangan.

## Penerapan di Bilabul

| Unsur RMT | Wujud di aplikasi | Berkas |
|---|---|---|
| Fase I, intensionalitas, makna | Tahap baru **Orientasi** di awal setiap modul: tujuan, "kenapa penting", fungsi kognitif yang dilatih, alat berpikir (2 kartu). | `components/RMT.jsx` (`TahapOrientasi`), `lib/rmt.js` (`RENCANA_MODUL`) |
| Fase II–III | Label fase di bawah navigasi tahap (Membangun konsep, Menemukan pola, Praktik konstruksi konsep, Bukti logis, Ide di konteks baru). | `LabelFase`, `FASE_TAHAP` |
| Fungsi kognitif diberi nama | Chip 🧠 di setiap soal latihan; diketuk untuk melihat artinya. | `ChipFungsi`, `pages/Modul.jsx` |
| Alat psikologis | Tiap modul menyebut alat utamanya (garis bilangan, tabel pola, hubungan kali-bagi, bahasa matematika). Garis bilangan tetap menjadi visual utama. | `RENCANA_MODUL[].alat` |
| Refleksi & evaluasi diri, transendensi | Sebelum skala beban kognitif: siswa memilih fungsi kognitif yang dipakai dan bagian tersulit; lalu satu kalimat transendensi. Disimpan sebagai kejadian `refleksi_rmt`. | `RefleksiRMT` |
| Guru sebagai mediator | **Tanya AI** berperan sebagai mediator RMT: membantu merumuskan masalah, mengaktifkan pengetahuan lama, memakai garis bilangan, menyebut fungsi kognitif, meminta bukti logis, menumbuhkan rasa mampu, dan menutup dengan satu pertanyaan balik. Contoh pertanyaan = siklus aktivitas belajar. | `backend/app/ai.py` (`PROMPT_TANYA`), `PERTANYAAN_RMT` |
| Bahasa matematika & bukti logis | Tahap "Jelaskan kembali" yang sudah ada (memilih alasan) menjadi Fase III "Bukti logis". | `TahapJelaskan` |

## Batasan yang dijaga

- Teks materi, soal, dan kunci di `src/content/` **tidak diubah**. Lapisan RMT ada di `lib/rmt.js` agar bisa diperiksa ahli materi terpisah.
- CLT tetap berlaku: kartu orientasi muat di layar 360×640 tanpa gulir, arti fungsi kognitif hanya muncul bila diketuk.
- Instrumen penelitian (tes, skala beban) tidak diubah; refleksi RMT ditempatkan sebelum skala beban dan tidak memengaruhi skor.
- Perlu dicatat di Bab III skripsi: urutan modul kini Orientasi → Ringkasan → … → Refleksi RMT → skala beban.
