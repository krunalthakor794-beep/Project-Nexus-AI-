# PROJECT NEXUS AI

A futuristic personal AI interface built with React, Vite and Express.

## Current foundation
- Responsive futuristic HUD dashboard
- NEXUS BRAIN, VOICE, VISION and AGENT module panels
- Hindi speech input where browser SpeechRecognition is supported
- Secure server-side Gemini AI chat endpoint
- API key stays on the server and is never sent to the browser

## Run locally
1. Install dependencies: `bun install`
2. Set `GEMINI_API_KEY` in your environment.
3. Start the API server: `bun run start`
4. For frontend development, run `bun run dev` in another terminal.

## Environment variables
- `GEMINI_API_KEY` — required; set privately in your hosting provider.
- `NEXUS_MODEL` — optional; defaults to `gemini-3.5-flash-lite`.
- `PORT` — optional; hosting platforms usually set this automatically.

## Production build
```bash
bun install
bun run build
bun run start
```

## Deploy
Use a Node hosting service such as Render. Build command: `bun install && bun run build`. Start command: `bun run start`. Add `GEMINI_API_KEY` in the service's private environment variables.

## Important
This is an early foundation. Camera analysis, persistent memory, speech output, and task automation are not active yet. Never put API keys in frontend code or commit them to GitHub.
