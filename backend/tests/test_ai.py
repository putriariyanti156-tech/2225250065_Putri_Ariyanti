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

    def palsu(pesan):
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
