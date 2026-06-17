# LMS Orchestration

Simple orchestrator for multiple Nemotron models.

## Setup

```bash
npm install
```

Create `.env`:

```
BASE_URL=http://127.0.0.1:9000/v1/chat/completions
MODEL_URL=http://127.0.0.1:9000/v1/models
```

## Run

```bash
# Default prompt
npm start

# Custom prompt
npm start -- "Explain dependency injection in JavaScript"
```

Outputs an array of `{role, output}` objects, one per model.
