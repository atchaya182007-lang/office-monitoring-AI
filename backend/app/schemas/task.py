
from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class TaskBase(BaseModel):
    employee_id: str
    title: str = Field(min_length=1, max_length=200)
    date: date
    done: bool = False


class TaskCreate(TaskBase):
    pass


class EmployeeTaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    date: date
    done: bool = False


class TaskDoneUpdate(BaseModel):
    done: bool


class TaskResponse(TaskBase):
    id: UUID

    model_config = ConfigDict(from_attributes=True)
