"use client";

import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const EXAMPLE_QUESTIONS = [
  "Which suppliers, at every tier, does the Aurora Smartphone depend on?",
  "How long will the Taiwan strike likely last, based on similar past events?",
  "Which products are affected by the fire at the Mexico chip sub-fab, and how long until it resolves?",
];

const ROUTE_COLORS = {
  graph: "#38bdf8",
  vector: "#a78bfa",
  hybrid: "#34d399",
};

export default function Home() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function askQuestion(q) {
    const questionToAsk = q ?? question;
    if (!questionToAsk.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: questionToAsk }),
      });
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(
        "Couldn't reach the backend. It may be waking up from sleep (free tier) -- try again in about 30 seconds."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        maxWidth: 720,
        margin: "0 auto",
        padding: "48px 24px",
        color: "#e2e8f0",
      }}
    >
      <h1 style={{ fontSize: 32, marginBottom: 4 }}>SupplyGraph</h1>
      <p style={{ color: "#94a3b8", marginBottom: 32 }}>
        Graph-RAG for multi-tier supply chain risk reasoning. Ask a question
        below -- the system decides whether it needs graph traversal,
        semantic search, or both.
      </p>

      <div style={{ marginBottom: 12 }}>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. Which products are affected if the Vietnam facility floods?"
          rows={3}
          style={{
            width: "100%",
            padding: 12,
            borderRadius: 8,
            border: "1px solid #334155",
            background: "#1e293b",
            color: "#e2e8f0",
            fontSize: 16,
            resize: "vertical",
          }}
        />
      </div>

      <button
        onClick={() => askQuestion()}
        disabled={loading}
        style={{
          padding: "10px 20px",
          borderRadius: 8,
          border: "none",
          background: loading ? "#475569" : "#2563eb",
          color: "white",
          fontSize: 15,
          cursor: loading ? "default" : "pointer",
          marginBottom: 24,
        }}
      >
        {loading ? "Thinking..." : "Ask"}
      </button>

      <div style={{ marginBottom: 32 }}>
        <p style={{ color: "#94a3b8", fontSize: 14, marginBottom: 8 }}>
          Try one of these:
        </p>
        {EXAMPLE_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => {
              setQuestion(q);
              askQuestion(q);
            }}
            disabled={loading}
            style={{
              display: "block",
              width: "100%",
              textAlign: "left",
              padding: "8px 12px",
              marginBottom: 8,
              borderRadius: 8,
              border: "1px solid #334155",
              background: "#1e293b",
              color: "#cbd5e1",
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            {q}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ color: "#f87171", marginBottom: 16 }}>{error}</div>
      )}

      {result && (
        <div
          style={{
            padding: 20,
            borderRadius: 12,
            background: "#1e293b",
            border: "1px solid #334155",
          }}
        >
          <span
            style={{
              display: "inline-block",
              padding: "4px 10px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              background: ROUTE_COLORS[result.route] || "#64748b",
              color: "#0f172a",
              marginBottom: 12,
              textTransform: "uppercase",
              letterSpacing: 0.5,
            }}
          >
            route: {result.route}
          </span>
          <p style={{ fontSize: 16, lineHeight: 1.6, margin: 0 }}>
            {result.answer}
          </p>
        </div>
      )}
    </main>
  );
}
