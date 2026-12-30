from sqlalchemy import Column, Text, DateTime, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID

from app.db.database import Base


class CoverageGap(Base):
    __tablename__ = "coverage_gaps"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()")
    )

    employee_id = Column(
        Text,
        ForeignKey("employees.employee_id"),
        nullable=True
    )

    camera_id = Column(
        Text,
        ForeignKey("cameras.id"),
        nullable=True
    )

    kind = Column(
        Text,
        nullable=False
    )

    start_time = Column(
        DateTime(timezone=True),
        nullable=False
    )

    end_time = Column(
        DateTime(timezone=True),
        nullable=True
    )

    note = Column(
        Text,
        nullable=False,
        server_default=text("''")
    )
    