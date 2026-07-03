import 'dotenv/config';
import { LLMRegistry } from '@google/adk';
import { OpenAILlm } from './models/openai_llm.js';
import { orchestrator } from './agents/orchestrator.js';

LLMRegistry.register(OpenAILlm);

export const rootAgent = orchestrator;
