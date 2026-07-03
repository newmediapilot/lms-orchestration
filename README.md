# LMS Orchestration

> GPT agent orchestration via Google ADK with shell, web search, file I/O, and code evaluation tools. Runs on local model via OpenAI-compatible API.

---

<img src="img.png" style="border:1px dashed white; padding: 1rem">

---

## Installation

```bash
npm install @newmediapilot/lms-orchestration
```

### CLI usage

```bash
npx lms-orchestrate
```

### Programmatic usage

```typescript
import { rootAgent, orchestrator, researcher, creative, technician } from '@newmediapilot/lms-orchestration';
import { webSearch, readUrl, shell, fileTool, memory, codeEval, calculator } from '@newmediapilot/lms-orchestration';
import { OpenAILlm, logger } from '@newmediapilot/lms-orchestration';
```

You will need [LM Studio](https://lmstudio.ai/download) with `openai/gpt-oss-20b` running over `http://localhost:9000/v1`.
These are all configurable via LM Studio.

## Development

```powershell
npm install
npm start
```

Configure `.env`:

```
OPENAI_BASE_URL=http://localhost:9000/v1
OPENAI_API_KEY=not-needed
GPT_MODEL=openai/gpt-oss-20b
```

## Build

```bash
npm run build     # Compile TypeScript to dist/
npm run typecheck # Type-check without emitting
```

## Publishing

```bash
npm login
npm run build
npm publish
```

## Tools

| Tool         | What it does                                        |
|--------------|-----------------------------------------------------|
| `web_search` | DuckDuckGo search for current information           |
| `read_url`   | Fetch and extract text from any URL                 |
| `shell`      | Execute shell commands                              |
| `file`       | Read, write, append, list directories, get metadata |
| `memory`     | Persistent key-value store across conversation      |
| `code_eval`  | Run JavaScript in a sandboxed VM                    |
| `calculator` | Accurate math expression evaluation                 |