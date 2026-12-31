
from datetime import date, datetime, time, timedelta, timezone
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from pydantic import BaseModel

from app.db.database import get_db
from app.models.activity_event import ActivityEvent
from app.models.employee import Employee
from app.models.camera import Camera
from app.schemas.activity_event import (
    ActivityEventCreate,
    ActivityEventResponse,
)


router = APIRouter(
    prefix="/activities",
    tags=["Activities"],
)


ALLOWED_ACTIVITIES = {
    "Typing",
    "Scrolling_Phone",
    "Group_Discussion",
    "Sitting",
    "Standing",
    "Walking",
    "Reading_Documents",
    "Writing",
    "eating",
    "Phone_Call",
    "Presentation",
    "unknown",
}


ALLOWED_REVIEW_STATUSES = {
    "unreviewed",
    "confirmed",
    "rejected",
}


# Request body schema for updating activity review status
class ActivityReviewUpdate(BaseModel):
    review_status: str


@router.get("/", response_model=List[ActivityEventResponse])
def get_activities(
    limit: Optional[int] = Query(None, ge=1, le=10000),
    from_date: Optional[date] = Query(None, alias="from"),
    to_date: Optional[date] = Query(None, alias="to"),
    employee_id: Optional[str] = None,
    camera_id: Optional[str] = None,
    department: Optional[str] = None,
    activity: Optional[str] = None,
    review_status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = (
        db.query(
            ActivityEvent,
            Employee.department,
            Camera.name.label("camera_name"),
            Camera.zone,
        )
        .outerjoin(
            Employee,
            ActivityEvent.employee_id == Employee.employee_id,
        )
        .join(
            Camera,
            ActivityEvent.camera_id == Camera.id,
        )
    )

    if from_date:
        start = datetime.combine(
            from_date,
            time.min,
            tzinfo=timezone.utc,
        )
        query = query.filter(
            ActivityEvent.timestamp >= start
        )

    if to_date:
        end = datetime.combine(
            to_date + timedelta(days=1),
            time.min,
            tzinfo=timezone.utc,
        )
        query = query.filter(
            ActivityEvent.timestamp < end
        )

    if employee_id:
        query = query.filter(
            ActivityEvent.employee_id == employee_id
        )

    if camera_id:
        query = query.filter(
            ActivityEvent.camera_id == camera_id
        )

    if department:
        query = query.filter(
            Employee.department == department
        )

    if activity:
        query = query.filter(
            ActivityEvent.activity == activity
        )

    if review_status:
        if review_status not in ALLOWED_REVIEW_STATUSES:
            raise HTTPException(
                status_code=422,
                detail="Invalid review status",
            )

        query = query.filter(
            ActivityEvent.review_status == review_status
        )

    query = query.order_by(
        ActivityEvent.timestamp.desc()
    )

    if limit:
        query = query.limit(limit)

    results = query.all()

    response = []

    for event, department, camera_name, zone in results:
        item = (
            ActivityEventResponse
            .model_validate(event)
            .model_dump()
        )

        item["department"] = department
        item["camera_name"] = camera_name
        item["zone"] = zone

        response.append(item)

    return response


@router.post(
    "/",
    response_model=ActivityEventResponse,
    status_code=201,
)
def create_activity(
    event: ActivityEventCreate,
    db: Session = Depends(get_db),
):
    if event.activity not in ALLOWED_ACTIVITIES:
        raise HTTPException(
            status_code=422,
            detail="Invalid activity type",
        )

    new_event = ActivityEvent(
        person_id=event.person_id,
        employee_id=event.employee_id,
        camera_id=event.camera_id,
        activity=event.activity,
        confidence=event.confidence,
    )

    db.add(new_event)

    try:
        db.commit()
        db.refresh(new_event)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Invalid employee ID or camera ID",
        )

    return new_event


@router.patch("/{event_id}/review")
def review_activity(
    event_id: UUID,
    payload: ActivityReviewUpdate,
    db: Session = Depends(get_db),
):
    review_status = payload.review_status

    if review_status not in ALLOWED_REVIEW_STATUSES:
        raise HTTPException(
            status_code=422,
            detail="Invalid review status",
        )

    event = (
        db.query(ActivityEvent)
        .filter(ActivityEvent.id == event_id)
        .first()
    )

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Activity event not found",
        )

    event.review_status = review_status

    try:
        db.commit()
        db.refresh(event)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to update activity review status",
        )

    return {
        "message": "Review status updated successfully",
        "id": str(event.id),
        "review_status": event.review_status,
    }
