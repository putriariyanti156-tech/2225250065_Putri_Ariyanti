"""Rute AI: cerita soal dari DeepSeek untuk siswa yang sudah bergabung ke kelas."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from .. import ai
from ..models import Siswa
from ..schemas import AiStatusOut, CeritaOut, CeritaReq
from ..security import batas_ai, siswa_saat_ini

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
