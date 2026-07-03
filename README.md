# LMS Orchestration

Multi-agent orchestration powered by **Google ADK (TypeScript)** — a GPT orchestrator routes your requests to three GPT specialist workers (research, creative, technical). All agents run on a single local GPT instance via an OpenAI-compatible API server.
(research, creative, technical).

All models run locally via an OpenAI-compatible API server.
In my case it was LM Studio.

## Architecture

```
User Request
    │
    ▼
┌─────────────────────┐
│  GPT Orchestrator   │  ← openai/gpt-oss-20b
│  (LlmAgent)         │     Analyzes, delegates, synthesizes
└────┬────────────┬───┘
     │            │
     ▼            ▼            ▼
┌──────────┐ ┌──────────┐ ┌──────────┐
│Researcher│ │ Creative │ │Technician│  ← all openai/gpt-oss-20b
│   GPT    │ │   GPT    │ │   GPT    │
└──────────┘ └──────────┘ └──────────┘
```

## Model Setup

| Agent          | Model                | `.env` var   |
|----------------|----------------------|--------------|
| `orchestrator` | `openai/gpt-oss-20b` | `GPT_MODEL`  |
| `researcher`   | `openai/gpt-oss-20b` | `GPT_MODEL`  |
| `creative`     | `openai/gpt-oss-20b` | `GPT_MODEL`  |
| `technician`   | `openai/gpt-oss-20b` | `GPT_MODEL`  |

## Requirements

- Node.js >= 18 (ESM)
- LM Studio (or any OpenAI-compatible local server)
- Model loaded: `openai/gpt-oss-20b` (single instance, all agents use it)

## Setup

```powershell
# 1. Install dependencies
npm install

# 2. Start LM Studio and load the models
#    - Open LM Studio > Local Inference Server
#    - Load openai/gpt-oss-20b and nvidia/nemotron-3-nano-4b
#    - Start the server (default: http://localhost:9000)

# 3. Verify .env matches your server
type .env
# OPENAI_BASE_URL=http://localhost:9000/v1
# OPENAI_API_KEY=not-needed
# GPT_MODEL=openai/gpt-oss-20b
```

## Usage

### Start

```powershell
# Shell chat
npx adk run src/adk/agent.ts

# Web UI
npx adk web
```

### Shutdown

- CLI chat: Ctrl+C
- Web UI: Ctrl+C in the terminal running `adk web`
- LM Studio: Stop the local inference server in the app
