# PROJECT NEXUS AI

A futuristic personal AI interface built with React, Vite, Express and Groq.

## Current foundation
- Responsive futuristic HUD dashboard
- NEXUS BRAIN, VOICE, VISION and AGENT module panels
- Hindi speech input where browser SpeechRecognition is supported
- Secure server-side AI chat endpoint using Groq
- API key stays on the server and is never sent to the browser

## Run locally
1. Install dependencies: `bun install`
2. Set `GROQ_API_KEY` in your environment.
3. Start the API server: `bun run start`
4. For frontend development, run `bun run dev` in another terminal.

## Environment variables
- `GROQ_API_KEY` — required, set privately in your hosting provider.
- `NEXUS_MODEL` — optional; defaults to `openai/gpt-oss-20b`.
- `PORT` — optional; hosting platforms usually set this automatically.

## Production build
```bash
bun install
bun run build
bun run start
```

## Deploy
Use a Node hosting service such as Render. Build command: `bun install && bun run build`. Start command: `bun run start`. Add `GROQ_API_KEY` in the service's private environment variables.

## Important
This is an early foundation. Camera analysis, persistent memory, speech output, and task automation are not active yet. Never put API keys in frontend code or commit them to GitHub.