
from sqlalchemy import Column, Text, DateTime, func

from app.db.database import Base


class Employee(Base):
    __tablename__ = "employees"

    employee_id = Column(
        Text,
        primary_key=True,
        index=False
    )

    name = Column(
        Text,
        nullable=False
    )

    department = Column(
        Text,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )
