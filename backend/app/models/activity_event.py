from sqlalchemy import Column, Text, DateTime, Float, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID

from app.db.database import Base


class ActivityEvent(Base):
    __tablename__ = "activity_events"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()")
    )

    person_id = Column(
        Text,
        nullable=False
    )

    employee_id = Column(
        Text,
        ForeignKey("employees.employee_id"),
        nullable=True
    )

    camera_id = Column(
        Text,
        ForeignKey("cameras.id"),
        nullable=False
    )

    activity = Column(
        Text,
        nullable=False
    )

    timestamp = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()")
    )

    confidence = Column(
        Float,
        nullable=True
    )

    review_status = Column(
        Text,
        nullable=False,
        server_default=text("'unreviewed'")
    )