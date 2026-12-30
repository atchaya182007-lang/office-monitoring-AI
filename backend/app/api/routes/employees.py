
from datetime import date
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import func
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from app.models.camera import Camera
from app.models.coverage_gap import CoverageGap
from app.db.database import get_db
from app.models.employee import Employee
from app.models.attendance import Attendance
from app.models.activity_event import ActivityEvent
from app.schemas.employee import EmployeeCreate, EmployeeResponse


router = APIRouter(
    prefix="/employees",
    tags=["Employees"]
)


# Get all employees with attendance and latest activity
@router.get("/", response_model=List[EmployeeResponse])
def get_employees(
    selected_date: date = Query(default_factory=date.today, alias="date"),
    db: Session = Depends(get_db)
):
    employees = db.query(Employee).order_by(Employee.name).all()

    attendance_records = (
        db.query(Attendance)
        .filter(Attendance.date == selected_date)
        .all()
    )

    attendance_map = {
        record.employee_id: record
        for record in attendance_records
    }

    activity_records = (
        db.query(ActivityEvent)
        .filter(
            ActivityEvent.timestamp >= selected_date,
            ActivityEvent.timestamp < date.fromordinal(selected_date.toordinal() + 1),
            ActivityEvent.employee_id.isnot(None),
        )
        .order_by(ActivityEvent.timestamp.desc())
        .all()
    )

    activity_map = {}
    for event in activity_records:
        if event.employee_id not in activity_map:
            activity_map[event.employee_id] = event.activity

    result = []

    for employee in employees:
        attendance = attendance_map.get(employee.employee_id)

        if attendance and attendance.check_in:
            attendance_status = (
                "checked_out" if attendance.check_out else "present"
            )
            check_in = attendance.check_in
            check_out = attendance.check_out
        else:
            attendance_status = "not_recorded"
            check_in = None
            check_out = None

        result.append({
            "employee_id": employee.employee_id,
            "name": employee.name,
            "department": employee.department,
            "created_at": employee.created_at,
            "attendance_status": attendance_status,
            "check_in": check_in,
            "check_out": check_out,
            "current_activity": activity_map.get(employee.employee_id),
        })

    return result


# Add a new employee
@router.post("/", response_model=EmployeeResponse, status_code=201)
def create_employee(
    employee: EmployeeCreate,
    db: Session = Depends(get_db)
):
    new_employee = Employee(
        employee_id=employee.employee_id,
        name=employee.name,
        department=employee.department
    )

    db.add(new_employee)

    try:
        db.commit()
        db.refresh(new_employee)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Employee ID already exists"
        )

    return new_employee

@router.get("/{employee_id}")
def get_employee_detail(
    employee_id: str,
    from_date: date = Query(..., alias="from"),
    to_date: date = Query(..., alias="to"),
    db: Session = Depends(get_db),
):
    if from_date > to_date:
        raise HTTPException(
            status_code=400,
            detail="From date cannot be after to date",
        )

    employee = (
        db.query(Employee)
        .filter(Employee.employee_id == employee_id)
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found",
        )

    timezone = ZoneInfo("Asia/Kolkata")
    start_datetime = datetime.combine(
        from_date, time.min, tzinfo=timezone
    )
    end_datetime = datetime.combine(
        to_date + timedelta(days=1), time.min, tzinfo=timezone
    )

    # Attendance history
    attendance_records = (
        db.query(Attendance)
        .filter(
            Attendance.employee_id == employee_id,
            Attendance.date >= from_date,
            Attendance.date <= to_date,
        )
        .order_by(Attendance.date.asc())
        .all()
    )

    attendance_history = [
        {
            "date": record.date.isoformat(),
            "check_in": record.check_in,
            "check_out": record.check_out,
            "presence_minutes": record.presence_minutes,
        }
        for record in attendance_records
    ]

    # Activity events with camera details
    event_records = (
        db.query(ActivityEvent, Camera, Employee)
        .join(Camera, ActivityEvent.camera_id == Camera.id)
        .outerjoin(
            Employee,
            ActivityEvent.employee_id == Employee.employee_id,
        )
        .filter(
            ActivityEvent.employee_id == employee_id,
            ActivityEvent.timestamp >= start_datetime,
            ActivityEvent.timestamp < end_datetime,
        )
        .order_by(ActivityEvent.timestamp.desc())
        .all()
    )

    events = [
        {
            "id": str(event.id),
            "person_id": event.person_id,
            "employee_id": event.employee_id,
            "department": linked_employee.department if linked_employee else None,
            "activity": event.activity,
            "timestamp": event.timestamp,
            "camera_id": event.camera_id,
            "camera_name": camera.name,
            "zone": camera.zone,
            "confidence": event.confidence,
            "review_status": event.review_status,
        }
        for event, camera, linked_employee in event_records
    ]

    # Coverage gaps
    gap_records = (
        db.query(CoverageGap)
        .filter(
            CoverageGap.employee_id == employee_id,
            CoverageGap.start_time < end_datetime,
            (
                (CoverageGap.end_time.is_(None))
                | (CoverageGap.end_time >= start_datetime)
            ),
        )
        .order_by(CoverageGap.start_time.asc())
        .all()
    )

    gaps = [
        {
            "kind": gap.kind,
            "start": gap.start_time,
            "end": gap.end_time,
            "note": gap.note or "",
        }
        for gap in gap_records
    ]

    # Attendance status for the selected end date
    selected_attendance = (
        db.query(Attendance)
        .filter(
            Attendance.employee_id == employee_id,
            Attendance.date == to_date,
        )
        .first()
    )

    if selected_attendance and selected_attendance.check_in:
        attendance_status = (
            "checked_out"
            if selected_attendance.check_out
            else "present"
        )
        check_in = selected_attendance.check_in
        check_out = selected_attendance.check_out
    else:
        attendance_status = "not_recorded"
        check_in = None
        check_out = None

    latest_activity = (
        db.query(ActivityEvent)
        .filter(
            ActivityEvent.employee_id == employee_id,
            ActivityEvent.timestamp >= start_datetime,
            ActivityEvent.timestamp < end_datetime,
        )
        .order_by(ActivityEvent.timestamp.desc())
        .first()
    )

    employee_data = {
        "employee_id": employee.employee_id,
        "name": employee.name,
        "department": employee.department,
        "attendance_status": attendance_status,
        "check_in": check_in,
        "check_out": check_out,
        "current_activity": (
            latest_activity.activity if latest_activity else None
        ),
    }

    return {
        "employee": employee_data,
        "attendance": attendance_history,
        "events": events,
        "gaps": gaps,
    }
