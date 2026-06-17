import 'dotenv/config';
import axios from 'axios';
import { createInterface } from 'node:readline';

console.log('--- Starting script ---');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('BASE_URL:', process.env.BASE_URL);
console.log('MODEL_URL:', process.env.MODEL_URL);

const BASE = process.env.BASE_URL;
const MODEL_URL = process.env.MODEL_URL;

async function call(model, messages) {
  console.log(`Calling model ${model} with ${messages.length} message(s)`);
  const res = await axios.post(BASE, {
    model,
    messages,
    temperature: 0.7
  });
  console.log('Raw response:', res.data);
  return res.data.choices[0].message.content;
}

async function fetchModels() {
  console.log('Fetching models from', MODEL_URL);
  const res = await axios.get(MODEL_URL);
  console.log('Full response:', res.data);
  let models = [];
  if (Array.isArray(res.data)) {
    models = res.data;
  } else if (Array.isArray(res.data.ata)) {
    models = res.data.ata;
  } else if (Array.isArray(res.data.data)) {
    models = res.data.data;
  }
  console.log('Models received:', models.length);
  return models;
}

function buildPipeline(models) {
  return models.map(m => {
    const parts = m.id.split(':');
    const modelId = parts[0];
    const role = parts[1] || 'assistant';
    return { callKey: modelId, role };
  });
}

export async function run(task, pipeline) {
  let context = task;
  const outputs = [];
  console.log('--- Running pipeline ---');
  for (const step of pipeline) {
    console.log(`Step: ${step.callKey} (${step.role})`);
    const result = await call(step.callKey, [
      { role: 'user', content: `${step.role.toUpperCase()}: \n${context}` }
    ]);
    console.log('Step output:', result);
    outputs.push({ role: step.role, output: result });
    context = result;
  }
  return outputs;
}

export async function runAll(task) {
  try {
    const models = await fetchModels();
    const pipeline = buildPipeline(models);
    return await run(task, pipeline);
  } catch (err) {
    console.error('Runtime error in runAll:', err);
    throw err;
  }
}

(async () => {
  const prompt = process.argv.slice(2).join(' ') || 'Build a REST API for notes';
  console.log('Prompt:', prompt);
  try {
    const outputs = await runAll(prompt);
    console.log('=== Final output ===', outputs);
  } catch (err) {
    console.error('Error running orchestration', err);
  }

  if (process.argv.includes('--followup')) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    console.log('Enter follow‑up questions (leave blank to exit)');
    rl.setPrompt('Follow-up> ');
    rl.prompt();
    for await (const line of rl) {
      const q = line.trim();
      if (!q) {
        rl.close();
        break;
      }
      console.log('Follow-up Prompt:', q);
      try {
        const out = await runAll(q);
        console.log('=== Follow-up output ===', out);
      } catch (err) {
        console.error('Error running follow-up', err);
      }
      rl.prompt();
    }
  }
})();
