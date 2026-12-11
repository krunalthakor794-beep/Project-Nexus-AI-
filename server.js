import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT || 3001);
const root = path.dirname(fileURLToPath(import.meta.url));
app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

const requestCounts = new Map();
app.use("/api", (req, res, next) => {
  const now = Date.now();
  const key = req.ip || "unknown";
  const current = requestCounts.get(key) || { count: 0, resetAt: now + 60_000 };
  if (now > current.resetAt) {
    current.count = 0;
    current.resetAt = now + 60_000;
  }
  current.count += 1;
  requestCounts.set(key, current);
  if (current.count > 30) return res.status(429).json({ error: "Too many requests. Please wait a minute." });
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "PROJECT NEXUS AI", aiConfigured: Boolean(process.env.GROQ_API_KEY) });
});

app.post("/api/chat", async (req, res) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "AI key is not configured on the server yet." });

  const incoming = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const messages = incoming
    .filter((item) => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string")
    .slice(-12)
    .map((item) => ({ role: item.role, content: item.content.slice(0, 4000) }));

  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "Please send a message first." });
  }

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.NEXUS_MODEL || "openai/gpt-oss-20b",
        messages: [
          {
            role: "system",
            content: "You are NEXUS, a helpful personal AI assistant. Reply naturally in the language the user uses, especially simple Hindi or English. Be concise, accurate, and honest. Never claim to perform phone actions, access private data, or complete tasks unless a connected tool actually confirms it. Ask for permission before consequential actions.",
          },
          ...messages,
        ],
        max_completion_tokens: 900,
        temperature: 0.6,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data?.error?.message || "The AI provider returned an error.";
      return res.status(response.status === 429 ? 429 : 502).json({ error: message.slice(0, 300) });
    }
    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return res.status(502).json({ error: "The AI returned an empty response. Please try again." });
    }
    res.json({ reply: reply.trim() });
  } catch {
    res.status(502).json({ error: "Could not connect to the AI service. Please try again." });
  }
});

app.use(express.static(path.join(root, "dist")));
app.get("*", (_req, res) => {
  res.sendFile(path.join(root, "dist", "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`PROJECT NEXUS AI server running on port ${port}`);
});