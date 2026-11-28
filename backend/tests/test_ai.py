import json

from app import ai
from app.config import pengaturan
from tests.conftest import masuk

SOAL = {"tema": "suhu", "operasi": "+", "a": -3, "b": 5, "jawaban": 2}


def _token_siswa(klien) -> dict:
    h = masuk(klien)
    kelas = klien.post("/api/kelas", json={"nama": "7A"}, headers=h).json()
    r = klien.post("/api/siswa/gabung", json={"kode_kelas": kelas["kode_kelas"], "kode_siswa": "S01", "persetujuan": True})
    return {"X-Token-Perangkat": r.json()["token_perangkat"]}


def _aktifkan(monkeypatch, balasan: str) -> list:
    terkirim: list = []
    monkeypatch.setattr(pengaturan, "deepseek_api_key", "kunci-uji")

    def palsu(pesan, **_opsi):
        terkirim.append(pesan)
        return balasan

    monkeypatch.setattr(ai, "_panggil_deepseek", palsu)
    return terkirim


def test_status_nonaktif_tanpa_kunci(klien, monkeypatch):
    monkeypatch.setattr(pengaturan, "deepseek_api_key", "")
    assert klien.get("/api/ai/status").json() == {"aktif": False}


def test_cerita_butuh_token_siswa(klien):
    assert klien.post("/api/ai/cerita", json=SOAL).status_code == 401


def test_cerita_tanpa_kunci_503(klien, monkeypatch):
    monkeypatch.setattr(pengaturan, "deepseek_api_key", "")
    assert klien.post("/api/ai/cerita", json=SOAL, headers=_token_siswa(klien)).status_code == 503


def test_cerita_berhasil_tanpa_data_siswa(klien, monkeypatch):
    balasan = {"cerita": "Pagi ini suhu −3°C. Siang naik 5°C.", "pertanyaan": "Berapa suhu siang ini?", "tafsir": "Suhu siang 2°C, di atas nol."}
    terkirim = _aktifkan(monkeypatch, json.dumps(balasan))
    r = klien.post("/api/ai/cerita", json=SOAL, headers=_token_siswa(klien))
    assert r.status_code == 200, r.text
    assert r.json() == balasan
    # Kode siswa/kelas tidak ikut dikirim ke DeepSeek.
    assert "S01" not in json.dumps(terkirim, ensure_ascii=False)


def test_balasan_rusak_atau_panjang_ditolak(klien, monkeypatch):
    hs = _token_siswa(klien)
    _aktifkan(monkeypatch, "bukan json")
    assert klien.post("/api/ai/cerita", json=SOAL, headers=hs).status_code == 503
    _aktifkan(monkeypatch, json.dumps({"cerita": "kata " * 80, "pertanyaan": "Berapa?", "tafsir": "Itu."}))
    assert klien.post("/api/ai/cerita", json=SOAL, headers=hs).status_code == 503


def test_input_divalidasi_dan_dibatasi(klien, monkeypatch):
    hs = _token_siswa(klien)
    assert klien.post("/api/ai/cerita", json={**SOAL, "tema": "bebas"}, headers=hs).status_code == 422
    _aktifkan(monkeypatch, json.dumps({"cerita": "Suhu −3°C lalu naik 5°C.", "pertanyaan": "Berapa suhunya?", "tafsir": "2°C."}))
    kode = [klien.post("/api/ai/cerita", json=SOAL, headers=hs).status_code for _ in range(11)]
    assert kode[:10] == [200] * 10 and kode[10] == 429


# ---------------- Tanya AI ----------------

TANYA = {"pertanyaan": "Kenapa 5 − (−3) jadi 8?", "konteks": "Modul 2 Pengurangan", "riwayat": []}


def test_tanya_butuh_bergabung(klien):
    assert klien.post("/api/ai/tanya", json=TANYA).status_code == 401


def test_tanya_siswa_dan_guru(klien, monkeypatch):
    terkirim = _aktifkan(monkeypatch, "Mengurangi −3 sama dengan menambah 3. Jadi 5 − (−3) = 5 + 3 = 8.")
    hs = _token_siswa(klien)
    r = klien.post("/api/ai/tanya", json={**TANYA, "riwayat": [{"peran": "siswa", "teks": "halo"}, {"peran": "ai", "teks": "Hai!"}]}, headers=hs)
    assert r.status_code == 200, r.text
    assert "5 + 3 = 8" in r.json()["jawaban"]
    isi = json.dumps(terkirim, ensure_ascii=False)
    assert "S01" not in isi and "Modul 2 Pengurangan" in isi
    # guru juga boleh bertanya
    assert klien.post("/api/ai/tanya", json=TANYA, headers=masuk(klien)).status_code == 200


def test_tanya_menyamarkan_data_pribadi(klien, monkeypatch):
    terkirim = _aktifkan(monkeypatch, "Baik.")
    soal = {**TANYA, "pertanyaan": "nomorku 081234567890 dan emailku anak@contoh.id, apa itu bilangan bulat?"}
    assert klien.post("/api/ai/tanya", json=soal, headers=_token_siswa(klien)).status_code == 200
    isi = json.dumps(terkirim, ensure_ascii=False)
    assert "081234567890" not in isi and "anak@contoh.id" not in isi


def test_tanya_dibatasi_per_menit(klien, monkeypatch):
    _aktifkan(monkeypatch, "Oke.")
    hs = _token_siswa(klien)
    kode = [klien.post("/api/ai/tanya", json=TANYA, headers=hs).status_code for _ in range(9)]
    assert kode[:8] == [200] * 8 and kode[8] == 429
