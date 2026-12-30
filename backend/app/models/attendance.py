from sqlalchemy import (
    Column,
    Text,
    Date,
    DateTime,
    Integer,
    ForeignKey,
    Computed
)

from app.db.database import Base


class Attendance(Base):
    __tablename__ = "attendance"

    employee_id = Column(
        Text,
        ForeignKey("employees.employee_id"),
        primary_key=True
    )

    date = Column(
        Date,
        primary_key=True
    )

    check_in = Column(
        DateTime(timezone=True),
        nullable=True
    )

    check_out = Column(
        DateTime(timezone=True),
        nullable=True
    )

    presence_minutes = Column(
        Integer,
        Computed(
            "((extract(epoch from (check_out - check_in)) / 60)::int)",
            persisted=True
        )
    )