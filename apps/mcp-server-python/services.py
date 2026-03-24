import json
from pathlib import Path
from typing import Any


PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = PROJECT_ROOT / "data" / "synthetic"


def _load_json(filename: str) -> Any:
    path = DATA_DIR / filename
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


CLAIMS = _load_json("claims.json")
MEMBERS = _load_json("members.json")
PRIOR_AUTH_RULES = _load_json("prior_auth_rules.json")


def _find_by_id(rows: list[dict[str, Any]], possible_keys: list[str], value: str) -> dict[str, Any] | None:
    for row in rows:
        for key in possible_keys:
            if str(row.get(key)) == value:
                return row
    return None


def get_claim(claim_id: str) -> dict[str, Any]:
    claim = _find_by_id(CLAIMS, ["claim_id", "claimId"], claim_id)

    if not claim:
        return {
            "found": False,
            "error": f"Claim {claim_id} not found",
            "citation": "claims dataset",
        }

    normalized = {
        "claimId": claim.get("claim_id") or claim.get("claimId"),
        "memberId": claim.get("member_id") or claim.get("memberId"),
        "status": claim.get("status"),
        "reason": claim.get("denial_reason") or claim.get("reason"),
        "procedureCode": claim.get("procedure_code") or claim.get("procedureCode"),
        "provider": claim.get("provider"),
        "serviceDate": claim.get("service_date") or claim.get("serviceDate"),
        "amount": claim.get("amount"),
        "priorAuthOnFile": claim.get("prior_auth_on_file") or claim.get("priorAuthOnFile"),
    }

    return {
        "found": True,
        "claim": normalized,
        "citation": "claims dataset",
    }


def get_member(member_id: str) -> dict[str, Any]:
    member = _find_by_id(MEMBERS, ["member_id", "memberId"], member_id)

    if not member:
        return {
            "found": False,
            "error": f"Member {member_id} not found",
            "citation": "members dataset",
        }

    normalized = {
        "memberId": member.get("member_id") or member.get("memberId"),
        "name": member.get("name"),
        "plan": member.get("plan"),
        "group": member.get("group"),
        "effectiveDate": member.get("effective_date") or member.get("effectiveDate"),
        "benefits": member.get("benefits", {}),
    }

    return {
        "found": True,
        "member": normalized,
        "citation": "members dataset",
    }


def check_prior_auth(member_id: str, procedure_code: str) -> dict[str, Any]:
    rule = _find_by_id(PRIOR_AUTH_RULES, ["procedure_code", "procedureCode"], procedure_code)

    if not rule:
        return {
            "found": False,
            "error": f"No prior auth rule found for procedure {procedure_code}",
            "citation": "prior auth rules",
        }

    requires = bool(
        rule.get("requires_prior_auth")
        if rule.get("requires_prior_auth") is not None
        else rule.get("requiresPriorAuth", False)
    )

    authorization_on_file = False

    for claim in CLAIMS:
        claim_member_id = str(claim.get("member_id") or claim.get("memberId") or "")
        claim_proc_code = str(claim.get("procedure_code") or claim.get("procedureCode") or "")

        if claim_member_id == member_id and claim_proc_code == procedure_code:
            auth_value = claim.get("prior_auth_on_file")
            if auth_value is None:
                auth_value = claim.get("priorAuthOnFile")
            authorization_on_file = bool(auth_value) if auth_value is not None else False
            break

    return {
        "found": True,
        "memberId": member_id,
        "procedureCode": procedure_code,
        "requiresPriorAuth": requires,
        "authorizationOnFile": authorization_on_file,
        "notes": rule.get("notes") or rule.get("description") or "",
        "citation": "prior auth rules",
    }