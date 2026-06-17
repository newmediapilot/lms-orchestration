import 'dotenv/config';
import axios from 'axios';

const BASE = process.env.BASE_URL;
const MODEL_URL = process.env.MODEL_URL;

async function call(model, messages) {
  const res = await axios.post(BASE, {
    model,
    messages,
    temperature: 0.7
  });
  return res.data.choices[0].message.content;
}

async function fetchModels() {
  const res = await axios.get(MODEL_URL);
  return res.data.ata;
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

  for (const step of pipeline) {
    const result = await call(step.callKey, [
      { role: 'user', content: `${step.role.toUpperCase()}: \n${context}` }
    ]);

    outputs.push({ role: step.role, output: result });
    context = result;
  }

  return outputs;
}

export async function runAll(task) {
  const models = await fetchModels();
  const pipeline = buildPipeline(models);
  return await run(task, pipeline);
}

if (import.meta.main) {
  (async () => {
  const prompt = process.argv.slice(2).join(' ') || 'Build a REST API for notes';
  console.log('Prompt:', prompt);
  try {
    const outputs = await runAll(prompt);
    console.log(outputs);
  } catch (err) {
    console.error('Error running orchestration', err);
  }
  console.log(outputs);
  })();
}

