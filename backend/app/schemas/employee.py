from datetime import datetime
from pydantic import BaseModel, ConfigDict


class EmployeeBase(BaseModel):
    employee_id: str
    name: str
    department: str


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeResponse(EmployeeBase):
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)