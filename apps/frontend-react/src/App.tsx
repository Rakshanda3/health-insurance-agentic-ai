import { useState } from "react";

type AskResponse = {
  answer?: string;
  intent?: string;
  confidence?: number;
  nextAction?: string;
  escalate?: boolean;
  citations?: string[];
  context?: Record<string, unknown>;
  toolTrace?: Array<Record<string, unknown>>;
  error?: string;
};

const EXAMPLES = [
  {
    label: "Claim denial",
    question: "Why was claim C-1023 denied?",
    claimId: "C-1023",
    memberId: "M-1001",
  },
  {
    label: "Prior auth",
    question: "Does procedure P-2001 require prior authorization for member M-1001?",
    claimId: "C-1024",
    memberId: "M-1001",
  },
  {
    label: "Benefits lookup",
    question: "What are this member's physical therapy benefits?",
    claimId: "C-1025",
    memberId: "M-1001",
  },
  {
    label: "Member lookup",
    question: "Show member M-1001 coverage details.",
    claimId: "C-1026",
    memberId: "M-1001",
  },
  {
    label: "Claim status",
    question: "What is the current status of claim C-1023?",
    claimId: "C-1023",
    memberId: "M-1001",
  },
];

export default function App() {
  const [question, setQuestion] = useState("Why was claim C-1023 denied?");
  const [claimId, setClaimId] = useState("C-1023");
  const [memberId, setMemberId] = useState("M-1001");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AskResponse | null>(null);

  const applyExample = (example: (typeof EXAMPLES)[number]) => {
    setQuestion(example.question);
    setClaimId(example.claimId);
    setMemberId(example.memberId);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("http://localhost:3001/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question,
          claimId,
          memberId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }

      setResult(data);
    } catch (error) {
      setResult({
        error: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setLoading(false);
    }
  };

  const renderValue = (value?: unknown) => {
    if (value === undefined || value === null || value === "") {
      return <span style={{ color: "#666" }}>—</span>;
    }

    if (typeof value === "object") {
      return (
        <pre
          style={{
            background: "#f6f6f6",
            padding: "12px",
            borderRadius: "8px",
            overflowX: "auto",
            fontSize: "14px",
            whiteSpace: "pre-wrap",
          }}
        >
          {JSON.stringify(value, null, 2)}
        </pre>
      );
    }

    return <span>{String(value)}</span>;
  };

  return (
    <div
      style={{
        fontFamily: "Arial, sans-serif",
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "32px 16px",
      }}
    >
      <h1 style={{ fontSize: "56px", marginBottom: "8px" }}>
        Health Insurance Agentic AI
      </h1>
      <p style={{ fontSize: "18px", marginBottom: "24px" }}>
        React frontend + TypeScript API + Python MCP tools server
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "24px",
        }}
      >
        <div
          style={{
            border: "1px solid #d9d9d9",
            borderRadius: "16px",
            padding: "20px",
          }}
        >
          <h2 style={{ fontSize: "32px", marginTop: 0 }}>Ask a question</h2>

          <form onSubmit={handleSubmit}>
            <label style={{ display: "block", marginBottom: "8px", fontSize: "18px" }}>
              Question
            </label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={4}
              style={{
                width: "100%",
                marginBottom: "16px",
                fontSize: "16px",
                padding: "8px",
                boxSizing: "border-box",
              }}
            />

            <label style={{ display: "block", marginBottom: "8px", fontSize: "18px" }}>
              Claim ID
            </label>
            <input
              value={claimId}
              onChange={(e) => setClaimId(e.target.value)}
              style={{
                width: "100%",
                marginBottom: "16px",
                fontSize: "16px",
                padding: "8px",
                boxSizing: "border-box",
              }}
            />

            <label style={{ display: "block", marginBottom: "8px", fontSize: "18px" }}>
              Member ID
            </label>
            <input
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              style={{
                width: "100%",
                marginBottom: "16px",
                fontSize: "16px",
                padding: "8px",
                boxSizing: "border-box",
              }}
            />

            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "12px 22px",
                fontSize: "18px",
                cursor: "pointer",
                marginBottom: "24px",
              }}
            >
              {loading ? "Submitting..." : "Submit"}
            </button>
          </form>

          <h3 style={{ fontSize: "24px" }}>Examples</h3>

          <div style={{ display: "grid", gap: "10px" }}>
            {EXAMPLES.map((example) => (
              <button
                key={example.label}
                type="button"
                onClick={() => applyExample(example)}
                style={{
                  width: "100%",
                  padding: "10px",
                  fontSize: "16px",
                  cursor: "pointer",
                }}
              >
                {example.label}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            border: "1px solid #d9d9d9",
            borderRadius: "16px",
            padding: "20px",
          }}
        >
          <h2 style={{ fontSize: "32px", marginTop: 0 }}>Response</h2>

          {!result && !loading && <p>No response yet.</p>}
          {loading && <p>Loading...</p>}

          {result && (
            <div style={{ display: "grid", gap: "14px", fontSize: "16px" }}>
              <div>
                <strong>Answer:</strong>
                <div>{renderValue(result.answer)}</div>
              </div>

              <div>
                <strong>Intent:</strong>
                <div>{renderValue(result.intent)}</div>
              </div>

              <div>
                <strong>Confidence:</strong>
                <div>{renderValue(result.confidence)}</div>
              </div>

              <div>
                <strong>Next action:</strong>
                <div>{renderValue(result.nextAction)}</div>
              </div>

              <div>
                <strong>Escalate:</strong>
                <div>{renderValue(result.escalate)}</div>
              </div>

              <div>
                <strong>Citations:</strong>
                <div>{renderValue(result.citations)}</div>
              </div>

              <div>
                <strong>Context:</strong>
                <div>{renderValue(result.context)}</div>
              </div>

              <div>
                <strong>Tool trace:</strong>
                <div>{renderValue(result.toolTrace)}</div>
              </div>

              <div>
                <strong>Error:</strong>
                <div>{renderValue(result.error)}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}