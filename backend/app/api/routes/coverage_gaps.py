
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List

from app.db.database import get_db
from app.models.coverage_gap import CoverageGap
from app.schemas.coverage_gap import (
    CoverageGapCreate,
    CoverageGapResponse
)


router = APIRouter(
    prefix="/coverage-gaps",
    tags=["Coverage Gaps"]
)


ALLOWED_KINDS = {
    "missing_coverage",
    "tracking_interrupted"
}


@router.get("/", response_model=List[CoverageGapResponse])
def get_coverage_gaps(db: Session = Depends(get_db)):
    gaps = (
        db.query(CoverageGap)
        .order_by(CoverageGap.start_time.desc())
        .all()
    )
    return gaps


@router.post("/", response_model=CoverageGapResponse, status_code=201)
def create_coverage_gap(
    gap: CoverageGapCreate,
    db: Session = Depends(get_db)
):
    if gap.kind not in ALLOWED_KINDS:
        raise HTTPException(
            status_code=422,
            detail="Invalid coverage gap kind"
        )

    new_gap = CoverageGap(
        employee_id=gap.employee_id,
        camera_id=gap.camera_id,
        kind=gap.kind,
        start_time=gap.start_time,
        end_time=gap.end_time,
        note=gap.note
    )

    db.add(new_gap)

    try:
        db.commit()
        db.refresh(new_gap)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Invalid employee ID or camera ID"
        )

    return new_gap
