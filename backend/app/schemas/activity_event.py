
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ActivityEventBase(BaseModel):
    person_id: str
    employee_id: Optional[str] = None
    camera_id: str
    activity: str
    confidence: Optional[float] = None


class ActivityEventCreate(ActivityEventBase):
    pass


class ActivityEventResponse(ActivityEventBase):
    id: UUID
    timestamp: datetime
    review_status: str

    department: Optional[str] = None
    camera_name: Optional[str] = None
    zone: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

