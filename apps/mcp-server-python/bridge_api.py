from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from services import get_claim, get_member, check_prior_auth

app = FastAPI(title="health-insurance-mcp-bridge")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {
        "ok": True,
        "service": "mcp-bridge-api",
        "tools": ["get_claim", "get_member", "check_prior_auth"],
    }


@app.get("/claims/{claim_id}")
def claim_endpoint(claim_id: str):
    return get_claim(claim_id)


@app.get("/members/{member_id}")
def member_endpoint(member_id: str):
    return get_member(member_id)


@app.get("/prior-auth")
def prior_auth_endpoint(
    memberId: str = Query(...),
    procedureCode: str = Query(...),
):
    return check_prior_auth(memberId, procedureCode)