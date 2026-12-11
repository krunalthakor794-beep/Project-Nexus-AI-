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
  res.json({ ok: true, service: "PROJECT NEXUS AI", aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

app.post("/api/chat", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "Gemini API key is not configured on the server yet." });

  const profileName = typeof req.body?.profile?.name === "string" ? req.body.profile.name.trim().slice(0, 40) : "";
  const incoming = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const messages = incoming
    .filter((item) => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string")
    .slice(-12)
    .map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content.slice(0, 4000) }],
    }));

  // Gemini conversations must begin with a user message, not the UI's greeting.
  while (messages.length && messages[0].role === "model") messages.shift();

  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "Please send a message first." });
  }

  try {
    const model = process.env.NEXUS_MODEL || "gemini-3.5-flash-lite";
    const requestBody = JSON.stringify({
      systemInstruction: {
        parts: [{
          text: "You are NEXUS, a helpful personal AI assistant. Reply naturally in the language the user uses, especially simple Hindi or English. Be concise, accurate, and honest. Never claim to perform phone actions, access private data, or complete tasks unless a connected tool actually confirms it. Ask for permission before consequential actions." + (profileName ? " The user’s saved preferred name is " + profileName + ". Address them by this name naturally when appropriate; do not ask their name again unless they correct it." : ""),
        }],
      },
      contents: messages,
      generationConfig: { maxOutputTokens: 900, temperature: 0.6 },
    });

    // Gemini can temporarily return 503 when its serving capacity is busy.
    // Retry a couple of times with a short exponential delay before reporting it.
    let response;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: requestBody,
      });
      if (response.status !== 503 || attempt === 2) break;
      await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data?.error?.message || "Gemini returned an error.";
      return res.status(response.status === 429 ? 429 : 502).json({ error: message.slice(0, 300) });
    }
    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();
    if (!reply) {
      return res.status(502).json({ error: "Gemini returned an empty response. Please try again." });
    }
    res.json({ reply });
  } catch {
    res.status(502).json({ error: "Could not connect to Gemini. Please try again." });
  }
});

app.use(express.static(path.join(root, "dist")));
app.get("*", (_req, res) => {
  res.sendFile(path.join(root, "dist", "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`PROJECT NEXUS AI server running on port ${port}`);
});
