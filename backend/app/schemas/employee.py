
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class EmployeeBase(BaseModel):
    employee_id: str
    name: str
    department: str


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeResponse(EmployeeBase):
    created_at: datetime
    attendance_status: str = "not_recorded"
    check_in: Optional[datetime] = None
    check_out: Optional[datetime] = None
    current_activity: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
