
from sqlalchemy import Column, Text, DateTime, func

from app.db.database import Base


class Camera(Base):
    __tablename__ = "cameras"

    id = Column(
        Text,
        primary_key=True
    )

    name = Column(
        Text,
        nullable=False
    )

    zone = Column(
        Text,
        nullable=False
    )

    status = Column(
        Text,
        nullable=False,
        server_default="offline"
    )

    stream_url = Column(
        Text,
        nullable=True
    )

    last_updated = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now()
    )
