from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .lib.config import get_settings
from .lib.database import init_db
from .routes import auth, analysis, billing

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="AI-powered real estate deal analysis platform",
    version="2.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup
@app.on_event("startup")
def startup():
    init_db()

# Health check
@app.get("/health")
def health():
    return {"status": "ok", "app": settings.app_name, "env": settings.environment}

# Include routers
app.include_router(auth.router, prefix="/api/v1")
app.include_router(analysis.router, prefix="/api/v1")
app.include_router(billing.router, prefix="/api/v1")
