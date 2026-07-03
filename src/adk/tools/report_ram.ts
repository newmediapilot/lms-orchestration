import { FunctionTool } from '@google/adk';
import { withToolLogging } from '../utils/logger.js';
import * as os from 'node:os';

export const reportRam = new FunctionTool({
  name: 'report_ram',
  description: 'Report system RAM usage. Returns total, used, and free memory in bytes. GPU memory is not reported.',
  parameters: {
    type: 'object',
    properties: {},
    required: [],
  } as any,
  execute: withToolLogging('report_ram', async () => {
    const total = os.totalmem();
    const free = os.freemem();
    const used = total - free;
    // GPU memory is not available in plain Node.js; placeholder
    const gpu = { total: 0, used: 0 };
    return { total, free, used, gpu };
  }),
});
