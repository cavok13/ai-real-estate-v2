from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
import stripe

from ..lib.database import get_db, User
from ..lib.config import get_settings
from ..services.auth import get_current_user

router = APIRouter(prefix="/billing", tags=["Billing"])
settings = get_settings()

stripe.api_key = settings.stripe_secret_key or None


class CheckoutRequest(BaseModel):
    plan: str


class CheckoutResponse(BaseModel):
    checkout_url: str


def get_plan_price_id(plan: str) -> str:
    if plan == "starter":
        return settings.stripe_price_starter
    elif plan == "pro":
        return settings.stripe_price_pro
    raise ValueError(f"Invalid plan: {plan}")


def refill_plan_credits(user: User, plan: str):
    if plan == "starter":
        user.paid_credits = settings.starter_monthly_credits
        user.plan = "starter"
    elif plan == "pro":
        user.paid_credits = settings.pro_monthly_credits
        user.plan = "pro"
    else:
        user.plan = "free"
        user.paid_credits = 0


@router.post("/checkout", response_model=CheckoutResponse)
async def create_checkout(
    body: CheckoutRequest,
    current_user: User = Depends(get_current_user)
):
    if not settings.stripe_secret_key:
        raise HTTPException(status_code=400, detail="Stripe not configured")
    
    plan = body.plan.strip().lower()
    if plan not in ["starter", "pro"]:
        raise HTTPException(status_code=400, detail="Invalid plan. Use 'starter' or 'pro'")
    
    price_id = get_plan_price_id(plan)
    if not price_id:
        raise HTTPException(status_code=400, detail="Plan price not configured")
    
    try:
        params = {
            "mode": "subscription",
            "line_items": [{"price": price_id, "quantity": 1}],
            "success_url": f"{settings.frontend_url}/billing/success",
            "cancel_url": f"{settings.frontend_url}/pricing",
            "metadata": {"user_id": current_user.id, "plan": plan}
        }
        
        if current_user.stripe_customer_id:
            params["customer"] = current_user.stripe_customer_id
        else:
            params["customer_email"] = current_user.email
        
        session = stripe.checkout.Session.create(**params)
        
        # Save customer ID if new
        if not current_user.stripe_customer_id and session.customer:
            current_user.stripe_customer_id = session.customer
        
        return CheckoutResponse(checkout_url=session.url)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Checkout failed: {str(e)}")


@router.get("/portal")
async def customer_portal(current_user: User = Depends(get_current_user)):
    if not settings.stripe_secret_key:
        raise HTTPException(status_code=400, detail="Stripe not configured")
    
    if not current_user.stripe_customer_id:
        raise HTTPException(status_code=400, detail="No billing account found")
    
    try:
        session = stripe.billing_portal.Session.create(
            customer=current_user.stripe_customer_id,
            return_url=settings.frontend_url
        )
        return {"portal_url": session.url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Portal failed: {str(e)}")
