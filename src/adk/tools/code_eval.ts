import { FunctionTool } from '@google/adk';
import * as vm from 'node:vm';
import { withToolLogging } from '../utils/logger.js';

export const codeEval = new FunctionTool({
  name: 'code_eval',
  description: 'Execute JavaScript code in a restricted VM. Use for calculations, data transformations, testing snippets. Blocked from accessing the filesystem, network, or Node.js APIs.',
  parameters: {
    type: 'object',
    properties: {
      code: { type: 'string', description: 'JavaScript code to execute' },
      timeout: { type: 'number', description: 'Execution timeout in ms (default: 5000)' },
    },
    required: ['code'],
  } as any,
  execute: withToolLogging('code_eval', (input: unknown) => {
    const { code, timeout = 5000 } = input as { code: string; timeout?: number };
    const logs: string[] = [];
    const sandbox = {
      console: { log: (...args: unknown[]) => logs.push(args.map(String).join(' ')) },
      Math, JSON, Date, RegExp, Map, Set,
      parseInt, parseFloat, isNaN, isFinite,
    };
    const context = vm.createContext(sandbox);
    try {
      const script = new vm.Script(code, {
        filename: 'eval.js',
        codeGeneration: { strings: false, wasm: false },
      } as any);
      const result = script.runInNewContext(context, { timeout });
      const output = result !== undefined ? String(result).slice(0, 10000) : undefined;
      return { result: output, logs: logs.slice(0, 100), success: true };
    } catch (err) {
      return { error: err instanceof Error ? err.message : String(err), logs: logs.slice(0, 100), success: false };
    }
  }),
});
