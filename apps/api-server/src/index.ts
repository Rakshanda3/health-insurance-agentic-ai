import "dotenv/config";
import express from "express";
import cors from "cors";
import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import {
  checkPriorAuth,
  getBridgeHealth,
  getClaim,
  getMember,
} from "./mcpBridgeClient.js";
import type { AskRequest, AskResponse, ToolName, ToolTraceItem } from "./types.js";

const app = express();

const PORT = Number(process.env.PORT || 3001);
const OPENAI_MODEL = process.env.OPENAI_MODEL || "llama-3.3-70b-versatile";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});

app.use(cors({ origin: true }));
app.options("*", cors());
app.use(express.json());

const tools = [
  {
    type: "function" as const,
    function: {
      name: "get_claim",
      description:
        "Get healthcare claim details including status, denial reason, procedure code, provider, service date, and amount.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          claimId: {
            type: "string",
            description: "Healthcare claim ID such as C-1023",
          },
        },
        required: ["claimId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_member",
      description:
        "Get healthcare member details including plan, group, effective date, and benefits.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          memberId: {
            type: "string",
            description: "Healthcare member ID such as M-1001",
          },
        },
        required: ["memberId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "check_prior_auth",
      description:
        "Check whether a procedure code requires prior authorization for a member, and whether authorization is on file.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          memberId: {
            type: "string",
            description: "Healthcare member ID such as M-1001",
          },
          procedureCode: {
            type: "string",
            description: "Procedure code such as P-2001",
          },
        },
        required: ["memberId", "procedureCode"],
      },
    },
  },
];

async function runTool(
  toolName: ToolName,
  args: Record<string, unknown>
): Promise<unknown> {
  if (toolName === "get_claim") {
    return getClaim(String(args.claimId || ""));
  }

  if (toolName === "get_member") {
    return getMember(String(args.memberId || ""));
  }

  if (toolName === "check_prior_auth") {
    return checkPriorAuth(
      String(args.memberId || ""),
      String(args.procedureCode || "")
    );
  }

  throw new Error(`Unknown tool: ${toolName}`);
}

function safeJsonParse<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function extractJsonBlock(text: string): string {
  const trimmed = text.trim();

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");

  if (first !== -1 && last !== -1 && last > first) {
    return trimmed.slice(first, last + 1);
  }

  return trimmed;
}

app.get("/health", async (_req, res) => {
  try {
    const bridgeHealth = await getBridgeHealth();

    res.json({
      ok: true,
      service: "api-server",
      model: OPENAI_MODEL,
      hasApiKey: Boolean(process.env.OPENAI_API_KEY),
      baseUrl: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
      bridgeHealth,
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      service: "api-server",
      error:
        error instanceof Error ? error.message : "Unknown health check error",
    });
  }
});

app.post("/ask", async (req, res) => {
  try {
    const { question, claimId, memberId } = (req.body ?? {}) as AskRequest;

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        error: "OPENAI_API_KEY is missing in apps/api-server/.env",
      });
    }

    if (!question || !claimId || !memberId) {
      return res.status(400).json({
        error: "question, claimId, and memberId are required",
      });
    }

    const toolTrace: ToolTraceItem[] = [];

    const messages: ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: `You are a healthcare insurance agentic AI assistant.

You help support and operations teams answer:
- why a claim was denied
- whether prior authorization was required
- member coverage and benefits
- current claim status
- whether escalation is needed

Rules:
- Use tools whenever you need factual claim/member/prior-auth data.
- Never invent claim or member facts.
- Be concise and factual.
- After all tool calls are complete, your FINAL answer must be valid JSON only.
- Do not wrap JSON in markdown fences.
- Use this exact JSON shape:
{
  "answer": string,
  "intent": string,
  "confidence": number,
  "nextAction": string,
  "escalate": boolean,
  "citations": string[],
  "context": object
}
- confidence must be between 0 and 1.
- citations should reference internal sources like "claims dataset", "members dataset", "prior auth rules".
- context should include claimId, memberId, and the key factual support used.`,
      },
      {
        role: "user",
        content: `Question: ${question}

Claim ID: ${claimId}
Member ID: ${memberId}

Use tools as needed, then return final JSON only.`,
      },
    ];

    let finalText = "";

    for (let step = 0; step < 6; step += 1) {
      const completion = await openai.chat.completions.create({
        model: OPENAI_MODEL,
        messages,
        tools,
        tool_choice: "auto",
        temperature: 0.1,
      });

      const message = completion.choices[0]?.message;

      if (!message) {
        throw new Error("Model returned no message.");
      }

      const toolCalls = message.tool_calls ?? [];

      if (toolCalls.length === 0) {
        finalText =
          typeof message.content === "string" ? message.content : "";
        break;
      }

      messages.push({
        role: "assistant",
        content: typeof message.content === "string" ? message.content : "",
        tool_calls: toolCalls,
      });

      for (const toolCall of toolCalls) {
        const toolName = toolCall.function.name as ToolName;
        const args = safeJsonParse<Record<string, unknown>>(
          toolCall.function.arguments || "{}",
          {}
        );

        const result = await runTool(toolName, args);

        toolTrace.push({
          tool: toolName,
          args,
          result,
        });

        messages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify(result),
        });
      }
    }

    if (!finalText) {
      finalText = JSON.stringify({
        answer: "The model did not return a final answer.",
        intent: "unknown",
        confidence: 0.3,
        nextAction: "Retry the request and review tool outputs.",
        escalate: true,
        citations: ["model response"],
        context: { claimId, memberId },
      });
    }

    const cleanedText = extractJsonBlock(finalText);

    let parsed: Omit<AskResponse, "toolTrace">;

    try {
      parsed = JSON.parse(cleanedText) as Omit<AskResponse, "toolTrace">;
    } catch {
      parsed = {
        answer: finalText,
        intent: "unknown",
        confidence: 0.5,
        nextAction: "Review tool results and retry.",
        escalate: true,
        citations: ["model response"],
        context: {
          claimId,
          memberId,
        },
      };
    }

    return res.json({
      ...parsed,
      toolTrace,
    });
  } catch (error) {
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Unknown API server error",
    });
  }
});

app.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`);
});