
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List

from app.db.database import get_db
from app.models.activity_event import ActivityEvent
from app.schemas.activity_event import (
    ActivityEventCreate,
    ActivityEventResponse
)


router = APIRouter(
    prefix="/activity-events",
    tags=["Activity Events"]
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
    "unknown"
}


@router.get("/", response_model=List[ActivityEventResponse])
def get_activity_events(db: Session = Depends(get_db)):
    events = (
        db.query(ActivityEvent)
        .order_by(ActivityEvent.timestamp.desc())
        .all()
    )
    return events


@router.post("/", response_model=ActivityEventResponse, status_code=201)
def create_activity_event(
    event: ActivityEventCreate,
    db: Session = Depends(get_db)
):
    if event.activity not in ALLOWED_ACTIVITIES:
        raise HTTPException(
            status_code=422,
            detail="Invalid activity type"
        )

    new_event = ActivityEvent(
        person_id=event.person_id,
        employee_id=event.employee_id,
        camera_id=event.camera_id,
        activity=event.activity,
        confidence=event.confidence
    )

    db.add(new_event)

    try:
        db.commit()
        db.refresh(new_event)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Invalid employee ID or camera ID"
        )

    return new_event
