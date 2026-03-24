from mcp.server.fastmcp import FastMCP
from services import get_claim, get_member, check_prior_auth

mcp = FastMCP("health-insurance-mcp-server")


@mcp.tool()
def get_claim_tool(claim_id: str):
    """Get claim details by claim ID."""
    return get_claim(claim_id)


@mcp.tool()
def get_member_tool(member_id: str):
    """Get member details by member ID."""
    return get_member(member_id)


@mcp.tool()
def check_prior_auth_tool(member_id: str, procedure_code: str):
    """Check whether a procedure requires prior auth for a member."""
    return check_prior_auth(member_id, procedure_code)


if __name__ == "__main__":
    mcp.run()