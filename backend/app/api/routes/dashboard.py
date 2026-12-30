
from datetime import date
from collections import defaultdict

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.db.database import get_db
from app.models.employee import Employee
from app.models.attendance import Attendance
from app.models.activity_event import ActivityEvent
from app.models.camera import Camera


router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary")
def dashboard_summary(db: Session = Depends(get_db)):
    today = date.today()

    total_employees = db.query(Employee).count()

    present_today = (
        db.query(Attendance)
        .filter(
            Attendance.date == today,
            Attendance.check_in.isnot(None),
            Attendance.check_out.is_(None),
        )
        .count()
    )

    active_cameras = (
        db.query(Camera)
        .filter(func.lower(Camera.status) == "online")
        .count()
    )

    activity_events = (
        db.query(ActivityEvent)
        .filter(func.date(ActivityEvent.timestamp) == today)
        .count()
    )

    return {
        "total_employees": total_employees,
        "present_today": present_today,
        "active_cameras": active_cameras,
        "activity_events": activity_events,
    }



@router.get("/analytics")
def dashboard_analytics(
    selected_date: date = Query(alias="date"),
    db: Session = Depends(get_db),
):
    events = (
        db.query(ActivityEvent)
        .filter(func.date(ActivityEvent.timestamp) == selected_date)
        .order_by(ActivityEvent.timestamp.asc())
        .all()
    )

    buckets = defaultdict(lambda: defaultdict(int))

    for event in events:
        hour = event.timestamp.strftime("%H:00")
        buckets[hour][event.activity] += 1

    return [
        {
            "hour": f"{hour:02d}:00",
            "counts": dict(buckets[f"{hour:02d}:00"]),
        }
        for hour in range(24)
    ]

@router.get("/workstation-time")
def get_workstation_time(
    target_date: date = Query(..., alias="date"),
    db: Session = Depends(get_db),
):
    employees = db.query(Employee).all()

    events = (
        db.query(ActivityEvent)
        .filter(func.date(ActivityEvent.timestamp) == target_date)
        .filter(ActivityEvent.employee_id.isnot(None))
        .order_by(
            ActivityEvent.employee_id,
            ActivityEvent.camera_id,
            ActivityEvent.timestamp,
        )
        .all()
    )

    totals = {
        employee.employee_id: {
            "employee_id": employee.employee_id,
            "name": employee.name,
            "workstation_minutes": 0.0,
            "idle_minutes": 0.0,
            "other_minutes": 0.0,
        }
        for employee in employees
    }

    grouped = defaultdict(list)

    for event in events:
        key = (event.employee_id, event.camera_id)
        grouped[key].append(event)

    workstation = {"Typing", "Writing", "Reading_Documents"}
    idle = {"Sitting"}

    for (employee_id, camera_id), records in grouped.items():
        for index in range(len(records) - 1):
            current = records[index]
            next_event = records[index + 1]

            seconds = min(
                max(
                    0,
                    (next_event.timestamp - current.timestamp).total_seconds(),
                ),
                300,
            )

            activity = current.activity

            if activity in workstation:
                category = "workstation_minutes"
            elif activity in idle:
                category = "idle_minutes"
            else:
                category = "other_minutes"

            totals[employee_id][category] += seconds / 60

    return [
        {
            **item,
            "workstation_minutes": round(item["workstation_minutes"], 2),
            "idle_minutes": round(item["idle_minutes"], 2),
            "other_minutes": round(item["other_minutes"], 2),
        }
        for item in totals.values()
    ]