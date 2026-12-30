
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class CoverageGapBase(BaseModel):
    employee_id: Optional[str] = None
    camera_id: Optional[str] = None
    kind: str
    start_time: datetime
    end_time: Optional[datetime] = None
    note: str = ""


class CoverageGapCreate(CoverageGapBase):
    pass


class CoverageGapResponse(CoverageGapBase):
    id: UUID

    model_config = ConfigDict(from_attributes=True)
    