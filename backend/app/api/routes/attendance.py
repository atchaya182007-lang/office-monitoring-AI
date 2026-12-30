
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List

from app.db.database import get_db
from app.models.attendance import Attendance
from app.schemas.attendance import (
    AttendanceCreate,
    AttendanceResponse
)


router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"]
)


@router.get("/", response_model=List[AttendanceResponse])
def get_attendance(db: Session = Depends(get_db)):
    records = (
        db.query(Attendance)
        .order_by(Attendance.date.desc())
        .all()
    )
    return records


@router.post("/", response_model=AttendanceResponse, status_code=201)
def create_attendance(
    attendance: AttendanceCreate,
    db: Session = Depends(get_db)
):
    new_record = Attendance(
        employee_id=attendance.employee_id,
        date=attendance.date,
        check_in=attendance.check_in,
        check_out=attendance.check_out
    )

    db.add(new_record)

    try:
        db.commit()
        db.refresh(new_record)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Attendance record already exists or employee ID is invalid"
        )

    return new_record
