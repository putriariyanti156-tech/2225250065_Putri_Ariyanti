"""Rute AI: cerita soal dari DeepSeek untuk siswa yang sudah bergabung ke kelas."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from .. import ai
from ..database import ambil_db
from ..models import Siswa
from ..schemas import AiStatusOut, CeritaOut, CeritaReq, TanyaOut, TanyaReq
from ..security import batas_ai, batas_tanya_hari, batas_tanya_menit, guru_saat_ini, siswa_saat_ini

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.get("/status", response_model=AiStatusOut)
def status() -> AiStatusOut:
    return AiStatusOut(aktif=ai.ai_aktif())


@router.post("/cerita", response_model=CeritaOut)
def cerita(req: CeritaReq, siswa: Siswa = Depends(siswa_saat_ini)) -> CeritaOut:
    # Dibatasi per siswa (bukan per IP), karena satu kelas biasanya berbagi satu IP.
    batas_ai.cek(f"siswa-{siswa.id}")
    try:
        hasil = ai.buat_cerita(req.tema, req.operasi, req.a, req.b, req.jawaban)
    except ai.GalatAi as e:
        raise HTTPException(status_code=503, detail=str(e)) from None
    return CeritaOut(**hasil)


def penanya(
    x_token_perangkat: str | None = Header(default=None),
    authorization: str | None = Header(default=None),
    db: Session = Depends(ambil_db),
) -> str:
    """Siswa yang sudah bergabung ke kelas, atau guru yang sudah masuk. Mengembalikan kunci pembatas laju."""
    if x_token_perangkat:
        return f"siswa-{siswa_saat_ini(x_token_perangkat, db).id}"
    if authorization:
        return f"guru-{guru_saat_ini(authorization, db).id}"
    raise HTTPException(status_code=401, detail="Tanya AI bisa dipakai setelah bergabung ke kelas.")


@router.post("/tanya", response_model=TanyaOut)
def tanya(req: TanyaReq, kunci: str = Depends(penanya)) -> TanyaOut:
    # Teks pertanyaan TIDAK disimpan di server; hanya diteruskan ke DeepSeek tanpa identitas.
    batas_tanya_menit.cek(kunci)
    batas_tanya_hari.cek(kunci)
    try:
        jawaban = ai.jawab_tanya(req.pertanyaan, req.konteks, [r.model_dump() for r in req.riwayat])
    except ai.GalatAi as e:
        raise HTTPException(status_code=503, detail=str(e)) from None
    return TanyaOut(jawaban=jawaban)
