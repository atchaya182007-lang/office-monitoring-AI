from sqlalchemy import Column, Text, Date, Boolean, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID

from app.db.database import Base


class Task(Base):
    __tablename__ = "tasks"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()")
    )

    employee_id = Column(
        Text,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

    title = Column(
        Text,
        nullable=False
    )

    date = Column(
        Date,
        nullable=False
    )

    done = Column(
        Boolean,
        nullable=False,
        server_default=text("false")
    )