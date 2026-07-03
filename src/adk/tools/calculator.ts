import { FunctionTool } from '@google/adk';
import * as vm from 'node:vm';
import { withToolLogging } from '../utils/logger.js';

export const calculator = new FunctionTool({
  name: 'calculator',
  description: 'Evaluate a mathematical expression with +, -, *, /, **, %, parentheses, and Math.* functions. Returns the numeric result. Use instead of guessing numbers.',
  parameters: {
    type: 'object',
    properties: {
      expression: { type: 'string', description: 'Math expression to evaluate, e.g. "2 * (3 + 4)" or "Math.sqrt(144)"' },
    },
    required: ['expression'],
  } as any,
  execute: withToolLogging('calculator', async (input: unknown) => {
    const { expression } = input as { expression: string };
    const sandbox = { Math, result: undefined, error: undefined as string | undefined };
    const context = vm.createContext(sandbox);
    try {
      vm.runInNewContext(`result = (${expression})`, context, { timeout: 5000 });
      return { expression, result: sandbox.result, type: typeof sandbox.result };
    } catch (err) {
      return { expression, error: err instanceof Error ? err.message : String(err) };
    }
  }),
});
