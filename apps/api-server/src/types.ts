export type AskRequest = {
  question?: string;
  claimId?: string;
  memberId?: string;
};

export type ToolName = "get_claim" | "get_member" | "check_prior_auth";

export type ToolTraceItem = {
  tool: ToolName;
  args: Record<string, unknown>;
  result: unknown;
};

export type AskResponse = {
  answer: string;
  intent: string;
  confidence: number;
  nextAction: string;
  escalate: boolean;
  citations: string[];
  context: Record<string, unknown>;
  toolTrace: ToolTraceItem[];
};

export type ClaimToolResult = {
  found: boolean;
  claim?: Record<string, unknown>;
  error?: string;
  citation: string;
};

export type MemberToolResult = {
  found: boolean;
  member?: Record<string, unknown>;
  error?: string;
  citation: string;
};

export type PriorAuthToolResult = {
  found: boolean;
  memberId?: string;
  procedureCode?: string;
  requiresPriorAuth?: boolean;
  authorizationOnFile?: boolean;
  notes?: string;
  error?: string;
  citation: string;
};