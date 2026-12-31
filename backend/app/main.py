from fastapi import FastAPI

from app.api.routes import health, employees, cameras, activity_events, attendance, coverage_gaps, tasks, dashboard, reports
from fastapi.middleware.cors import CORSMiddleware
from fastapi import WebSocket

app = FastAPI(
    title="Office Monitoring AI",
    description="Backend API for Office Activity Monitoring System",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# API Routes
app.include_router(health.router, prefix="/api")
app.include_router(employees.router, prefix="/api")
app.include_router(cameras.router, prefix="/api")
app.include_router(activity_events.router, prefix="/api")
app.include_router(attendance.router, prefix="/api")
app.include_router(coverage_gaps.router, prefix="/api")
app.include_router(tasks.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(reports.router, prefix="/api")
app.include_router(tasks.employee_tasks_router, prefix="/api")
@app.get("/")
def home():
    return {
        "message": "Office Monitoring AI Backend is running!",
        "status": "success"
    }
@app.websocket("/ws/activities")
async def activities_websocket(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            await websocket.receive_text()
    except Exception:
        pass