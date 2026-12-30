from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List

from app.db.database import get_db
from app.models.camera import Camera
from app.schemas.camera import CameraCreate, CameraResponse


router = APIRouter(
    prefix="/cameras",
    tags=["Cameras"]
)


# Get all cameras
@router.get("/", response_model=List[CameraResponse])
def get_cameras(db: Session = Depends(get_db)):
    cameras = db.query(Camera).order_by(Camera.name).all()
    return cameras


# Add a new camera
@router.post("/", response_model=CameraResponse, status_code=201)
def create_camera(
    camera: CameraCreate,
    db: Session = Depends(get_db)
):
    new_camera = Camera(
        id=camera.id,
        name=camera.name,
        zone=camera.zone,
        status=camera.status,
        stream_url=camera.stream_url
    )

    db.add(new_camera)

    try:
        db.commit()
        db.refresh(new_camera)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Camera ID already exists or camera data is invalid"
        )

    return new_camera