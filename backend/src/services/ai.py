import json
from typing import Any, Optional
from groq import AsyncGroq

from ..lib.config import get_settings

settings = get_settings()


async def analyze_property_with_ai(
    property_data: dict[str, Any]
) -> dict[str, Any]:
    """Generate AI analysis for a property using Groq."""
    
    client = AsyncGroq(api_key=settings.groq_api_key)
    
    # Build the analysis prompt
    compact_data = json.dumps(property_data, ensure_ascii=False, sort_keys=True, indent=2)
    
    system_prompt = """You are a senior real estate investment analyst.
Return ONLY valid JSON with these exact keys:
{
  "headline": "short engaging title",
  "summary": "2-3 sentence investor-focused summary",
  "strengths": ["point 1", "point 2", "point 3"],
  "risks": ["risk 1", "risk 2"],
  "decision": "BUY" or "REVIEW" or "AVOID",
  "score_explanation": "brief explanation of the score",
  "next_step": "clear actionable next step"
}
Rules:
- strengths and risks must be arrays of short strings
- decision must be BUY, REVIEW, or AVOID
- Use only the provided facts, do not invent data
- Be concise and investor-focused"""
    
    user_prompt = f"""Analyze this property for an investor. Focus on deal quality, ROI, risks, and next step.

Property data:
{compact_data}"""

    try:
        completion = await client.chat.completions.create(
            model=settings.groq_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.2,
            max_tokens=900,
            response_format={"type": "json_object"}
        )
        
        content = completion.choices[0].message.content or "{}"
        parsed = json.loads(content)
        
        return {
            "success": True,
            "provider": "groq",
            "model": settings.groq_model,
            "analysis": parsed
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "provider": "groq",
            "model": settings.groq_model
        }


async def generate_deals_summary(
    search_params: dict[str, Any],
    candidates: list[dict[str, Any]]
) -> dict[str, Any]:
    """Generate AI summary for global property deals search."""
    
    client = AsyncGroq(api_key=settings.groq_api_key)
    
    top_candidates = candidates[:15]
    params_json = json.dumps(search_params, ensure_ascii=False, sort_keys=True, indent=2)
    deals_json = json.dumps(top_candidates, ensure_ascii=False, sort_keys=True, indent=2)
    
    system_prompt = """You are a senior global real estate investment advisor.
Return ONLY valid JSON:
{
  "strategy_summary": "brief overview of strategy",
  "best_deals": [
    {
      "id": "match with candidate id",
      "headline": "property headline",
      "why_good": "why this is attractive",
      "risks": "key risks",
      "decision": "BUY or WATCH or AVOID",
      "suggested_strategy": "investment approach"
    }
  ],
  "diversified_plan": "high-level diversification advice"
}
Rules:
- Use ONLY the provided candidate data
- Do NOT invent prices, cities, or yields
- Be concise and investor-focused"""
    
    user_prompt = f"""Find the best global property deals within budget.
Search parameters: {params_json}
Candidate deals: {deals_json}"""

    try:
        completion = await client.chat.completions.create(
            model=settings.groq_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.2,
            max_tokens=1200,
            response_format={"type": "json_object"}
        )
        
        content = completion.choices[0].message.content or "{}"
        parsed = json.loads(content)
        
        return {
            "success": True,
            "provider": "groq",
            "model": settings.groq_model,
            "summary": parsed
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "provider": "groq",
            "model": settings.groq_model
        }
