
from datetime import date
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.db.database import get_db
from app.models.task import Task
from app.schemas.task import (
    TaskCreate,
    TaskResponse,
    EmployeeTaskCreate,
    TaskDoneUpdate,
)


router = APIRouter(
    prefix="/tasks",
    tags=["Tasks"]
)

employee_tasks_router = APIRouter(
    prefix="/employees/{employee_id}/tasks",
    tags=["Employee Tasks"]
)


# Existing endpoints - retained

@router.get("/", response_model=List[TaskResponse])
def get_tasks(db: Session = Depends(get_db)):
    return (
        db.query(Task)
        .order_by(Task.date.desc())
        .all()
    )


@router.post("/", response_model=TaskResponse, status_code=201)
def create_task(
    task: TaskCreate,
    db: Session = Depends(get_db)
):
    new_task = Task(
        employee_id=task.employee_id,
        title=task.title,
        date=task.date,
        done=task.done
    )

    db.add(new_task)

    try:
        db.commit()
        db.refresh(new_task)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Invalid employee ID or task data"
        )

    return new_task


# Employee-specific endpoints - added for frontend

@employee_tasks_router.get("/", response_model=List[TaskResponse])
def get_employee_tasks(
    employee_id: str,
    from_date: Optional[date] = Query(None, alias="from"),
    to_date: Optional[date] = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    query = db.query(Task).filter(
        Task.employee_id == employee_id
    )

    if from_date:
        query = query.filter(Task.date >= from_date)

    if to_date:
        query = query.filter(Task.date <= to_date)

    return query.order_by(Task.date.desc()).all()


@employee_tasks_router.post(
    "/",
    response_model=TaskResponse,
    status_code=201
)
def create_employee_task(
    employee_id: str,
    task: EmployeeTaskCreate,
    db: Session = Depends(get_db),
):
    new_task = Task(
        employee_id=employee_id,
        title=task.title,
        date=task.date,
        done=task.done,
    )

    db.add(new_task)

    try:
        db.commit()
        db.refresh(new_task)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Invalid employee ID or task data"
        )

    return new_task


@employee_tasks_router.patch(
    "/{task_id}",
    response_model=TaskResponse
)
def update_employee_task(
    employee_id: str,
    task_id: UUID,
    update: TaskDoneUpdate,
    db: Session = Depends(get_db),
):
    task = (
        db.query(Task)
        .filter(
            Task.id == task_id,
            Task.employee_id == employee_id
        )
        .first()
    )

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found for this employee"
        )

    task.done = update.done

    db.commit()
    db.refresh(task)

    return task
