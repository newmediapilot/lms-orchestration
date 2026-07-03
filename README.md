# LMS Orchestration

> GPT-powered agent orchestration via Google ADK (TypeScript) with shell, web search, file I/O, and code evaluation tools. Runs on a single local model via an OpenAI-compatible API.

---

<img src="img.png" style="border:1px dashed white; padding: 1rem">

---


You will need [LM Studio](https://lmstudio.ai/download) with `openai/gpt-oss-20b` running over `http://localhost:9000/v1`.
These are all configurable via LM Studio.

## Setup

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