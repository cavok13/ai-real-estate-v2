import hashlib
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlparse, parse_qsl, urlencode, urlunparse

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..lib.database import get_db, User, AnalysisJob, AnalysisCache
from ..lib.config import get_settings
from ..services.auth import get_current_user, consume_credit, get_total_credits, new_id
from ..services.ai import analyze_property_with_ai

router = APIRouter(prefix="/analysis", tags=["Analysis"])
settings = get_settings()

TRACKING_PARAMS = {"utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid"}


class PropertyAnalysisRequest(BaseModel):
    property_url: str
    title: str | None = None
    address: str | None = None
    city: str | None = None
    country: str | None = None
    property_type: str | None = None
    price: float | None = None
    rent_estimate: float | None = None
    area_sqm: float | None = None
    bedrooms: int | None = None
    bathrooms: float | None = None
    roi: float | None = None
    deal_score: float | None = None
    risk_level: str | None = None
    notes: str | None = None
    extra_data: dict[str, Any] = Field(default_factory=dict)


class AnalysisResponse(BaseModel):
    cached: bool
    provider: str
    model: str
    remaining_credits: int
    credit_source: str | None
    analysis: dict[str, Any]


def normalize_url(url: str) -> str:
    parsed = urlparse(url.strip())
    scheme = parsed.scheme or "https"
    netloc = parsed.netloc.lower()
    path = parsed.path.rstrip("/")
    query_pairs = [(k, v) for k, v in parse_qsl(parsed.query, keep_blank_values=True) if k not in TRACKING_PARAMS]
    query = urlencode(sorted(query_pairs))
    return urlunparse((scheme, netloc, path, "", query, ""))


def build_cache_key(data: dict[str, Any]) -> str:
    canonical = str(sorted(data.items())).encode()
    return hashlib.sha256(canonical).hexdigest()


@router.post("", response_model=AnalysisResponse)
async def analyze_property(
    body: PropertyAnalysisRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.is_blocked:
        raise HTTPException(status_code=403, detail="Account blocked")
    
    if not current_user.is_email_verified:
        raise HTTPException(status_code=403, detail="Verify your email first")
    
    # Check credits
    if get_total_credits(current_user) <= 0:
        raise HTTPException(status_code=402, detail="No credits available")
    
    # Prepare payload
    payload = body.model_dump(exclude_none=True)
    normalized_url = normalize_url(payload["property_url"])
    cache_key = build_cache_key(payload)
    
    # Check cache
    cache = db.query(AnalysisCache).filter(
        AnalysisCache.cache_key == cache_key,
        AnalysisCache.expires_at > datetime.now(timezone.utc)
    ).first()
    
    if cache:
        # Log cached analysis
        job = AnalysisJob(
            id=new_id(),
            user_id=current_user.id,
            property_url=body.property_url,
            normalized_url=normalized_url,
            provider=cache.provider,
            model=cache.model,
            credits_charged=0,
            cached=True,
            response_json=cache.response_json,
            ip=request.client.host if request.client else None
        )
        db.add(job)
        db.commit()
        
        return AnalysisResponse(
            cached=True,
            provider=cache.provider,
            model=cache.model,
            remaining_credits=get_total_credits(current_user),
            credit_source=None,
            analysis=cache.response_json
        )
    
    # Consume credit
    try:
        credit_source = consume_credit(current_user)
    except ValueError:
        raise HTTPException(status_code=402, detail="No credits available")
    
    # Generate analysis
    result = await analyze_property_with_ai(payload)
    
    if not result["success"]:
        # Refund credit on failure
        if credit_source == "free":
            current_user.free_credits += 1
        else:
            current_user.paid_credits += 1
        db.commit()
        raise HTTPException(status_code=502, detail=f"AI analysis failed: {result.get('error')}")
    
    # Save to cache
    cache_row = AnalysisCache(
        id=new_id(),
        cache_key=cache_key,
        normalized_url=normalized_url,
        response_json=result["analysis"],
        provider=result["provider"],
        model=result["model"],
        expires_at=datetime.now(timezone.utc) + timedelta(hours=settings.analysis_cache_hours)
    )
    db.add(cache_row)
    
    # Log analysis job
    job = AnalysisJob(
        id=new_id(),
        user_id=current_user.id,
        property_url=body.property_url,
        normalized_url=normalized_url,
        provider=result["provider"],
        model=result["model"],
        credits_charged=1,
        credit_source=credit_source,
        cached=False,
        response_json=result["analysis"],
        ip=request.client.host if request.client else None
    )
    db.add(job)
    db.commit()
    
    return AnalysisResponse(
        cached=False,
        provider=result["provider"],
        model=result["model"],
        remaining_credits=get_total_credits(current_user),
        credit_source=credit_source,
        analysis=result["analysis"]
    )


@router.get("/history")
async def get_analysis_history(
    page: int = 1,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    offset = (page - 1) * limit
    
    jobs = db.query(AnalysisJob).filter(
        AnalysisJob.user_id == current_user.id
    ).order_by(AnalysisJob.created_at.desc()).offset(offset).limit(limit).all()
    
    total = db.query(AnalysisJob).filter(AnalysisJob.user_id == current_user.id).count()
    
    return {
        "items": [
            {
                "id": job.id,
                "property_url": job.property_url,
                "provider": job.provider,
                "model": job.model,
                "credits_charged": job.credits_charged,
                "cached": job.cached,
                "analysis": job.response_json,
                "created_at": job.created_at.isoformat()
            }
            for job in jobs
        ],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit
    }
