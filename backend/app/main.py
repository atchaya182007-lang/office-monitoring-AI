from fastapi import FastAPI
from app.api.routes import health

app = FastAPI(
    title="Office Monitoring AI",
    description="Backend API for Office Activity Monitoring System",
    version="1.0.0"
)

# Register API routers
app.include_router(health.router)


@app.get("/")
def home():
    return {
        "message": "Office Monitoring AI Backend is running!",
        "status": "success"
    }