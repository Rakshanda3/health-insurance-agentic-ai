import type {
  ClaimToolResult,
  MemberToolResult,
  PriorAuthToolResult,
} from "./types.js";

const MCP_BRIDGE_URL = process.env.MCP_BRIDGE_URL || "http://localhost:9000";

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Bridge request failed (${res.status}): ${text}`);
  }

  return (await res.json()) as T;
}

export async function getClaim(claimId: string): Promise<ClaimToolResult> {
  return fetchJson<ClaimToolResult>(
    `${MCP_BRIDGE_URL}/claims/${encodeURIComponent(claimId)}`
  );
}

export async function getMember(memberId: string): Promise<MemberToolResult> {
  return fetchJson<MemberToolResult>(
    `${MCP_BRIDGE_URL}/members/${encodeURIComponent(memberId)}`
  );
}

export async function checkPriorAuth(
  memberId: string,
  procedureCode: string
): Promise<PriorAuthToolResult> {
  return fetchJson<PriorAuthToolResult>(
    `${MCP_BRIDGE_URL}/prior-auth?memberId=${encodeURIComponent(
      memberId
    )}&procedureCode=${encodeURIComponent(procedureCode)}`
  );
}

export async function getBridgeHealth(): Promise<Record<string, unknown>> {
  return fetchJson<Record<string, unknown>>(`${MCP_BRIDGE_URL}/health`);
}