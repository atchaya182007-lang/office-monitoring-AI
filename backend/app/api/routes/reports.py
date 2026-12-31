
from datetime import date, datetime, time, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.activity_event import ActivityEvent
from app.models.employee import Employee
from app.models.camera import Camera
from app.schemas.activity_event import ActivityEventResponse


router = APIRouter(prefix="/reports", tags=["Reports"])

IST = timezone(timedelta(hours=5, minutes=30))


@router.get("", response_model=list[ActivityEventResponse])
def get_reports(
    from_date: Optional[date] = Query(None, alias="from"),
    to_date: Optional[date] = Query(None, alias="to"),
    department: Optional[str] = None,
    employee_id: Optional[str] = None,
    camera_id: Optional[str] = None,
    zone: Optional[str] = None,
    activity: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = (
        db.query(ActivityEvent, Employee.department, Camera.name, Camera.zone)
        .outerjoin(
            Employee,
            ActivityEvent.employee_id == Employee.employee_id
        )
        .join(
            Camera,
            ActivityEvent.camera_id == Camera.id
        )
    )

    if from_date:
        start = datetime.combine(from_date, time.min, tzinfo=IST)
        query = query.filter(ActivityEvent.timestamp >= start)

    if to_date:
        end = datetime.combine(
            to_date + timedelta(days=1),
            time.min,
            tzinfo=IST
        )
        query = query.filter(ActivityEvent.timestamp < end)

    if department:
        query = query.filter(Employee.department == department)

    if employee_id:
        query = query.filter(ActivityEvent.employee_id == employee_id)

    if camera_id:
        query = query.filter(ActivityEvent.camera_id == camera_id)

    if zone:
        query = query.filter(Camera.zone == zone)

    if activity:
        query = query.filter(ActivityEvent.activity == activity)

    results = query.order_by(ActivityEvent.timestamp.desc()).all()

    return [
        ActivityEventResponse(
            id=event.id,
            person_id=event.person_id,
            employee_id=event.employee_id,
            camera_id=event.camera_id,
            activity=event.activity,
            confidence=event.confidence,
            timestamp=event.timestamp,
            review_status=event.review_status,
            department=emp_department,
            camera_name=camera_name,
            zone=camera_zone,
        )
        for event, emp_department, camera_name, camera_zone in results
    ]
