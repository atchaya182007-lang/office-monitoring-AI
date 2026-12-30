from fastapi import FastAPI

from app.api.routes import health, employees, cameras, activity_events, attendance,coverage_gaps,tasks

app = FastAPI(
    title="Office Monitoring AI",
    description="Backend API for Office Activity Monitoring System",
    version="1.0.0"
)


# API Routes
app.include_router(health.router, prefix="/api")
app.include_router(employees.router, prefix="/api")
app.include_router(cameras.router, prefix="/api")
app.include_router(activity_events.router, prefix="/api")
app.include_router(attendance.router, prefix="/api")
app.include_router(coverage_gaps.router, prefix="/api")
app.include_router(tasks.router, prefix="/api")


@app.get("/")
def home():
    return {
        "message": "Office Monitoring AI Backend is running!",
        "status": "success"
    }