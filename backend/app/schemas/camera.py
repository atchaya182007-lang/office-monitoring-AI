from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class CameraBase(BaseModel):
    id: str
    name: str
    zone: str
    status: str = "offline"
    stream_url: Optional[str] = None


class CameraCreate(CameraBase):
    pass


class CameraResponse(CameraBase):
    last_updated: datetime

    model_config = ConfigDict(from_attributes=True)