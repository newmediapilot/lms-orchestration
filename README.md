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

## Scripts

| Script           | Description                                          |
|------------------|------------------------------------------------------|
| `prestart`       | Initializes the repository or recovers from history. |
| `build`          | Compile TypeScript to the `dist/` folder.            |
| `start`          | Launches the orchestrator.                           |
| `gitlist`        | List the last 100 git commits of the repository.     |
| `dev`            | Run the orchestrator with hot-reload.                |
| `adk:run`        | Execute ADK agents from the SDK.                     |
| `postinstall`    | Install Playwright dependencies.                     |
| `adk:web`        | Launch ADK web interface.                            |
| `typecheck`      | Type‑check the project without emitting.             |
| `prepack`        | Build before publishing the bundle.                  |
| `prepublishOnly` | Type‑check only before publishing.                   |
| `publish`        | Build the package and publish it to npm.             