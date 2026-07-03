import { FunctionTool } from '@google/adk';
import { exec } from 'node:child_process';
import * as path from 'node:path';
import { withToolLogging } from '../utils/logger.js';

export const shell = new FunctionTool({
  name: 'shell',
  description: 'Execute a shell command. Use for file operations, directory listing, data processing, and any command-line task. Returns stdout, stderr, exit code, and any error message.',
  parameters: {
    type: 'object',
    properties: {
      command: { type: 'string', description: 'Shell command to execute' },
      workdir: { type: 'string', description: 'Working directory (default: project root)' },
      timeout: { type: 'number', description: 'Timeout in milliseconds (default: 30000)' },
    },
    required: ['command'],
  } as any,
  execute: withToolLogging('shell', async (input: unknown) => {
    const { command, workdir, timeout = 30000 } = input as { command: string; workdir?: string; timeout?: number };
    return new Promise((resolve) => {
      exec(
        command,
        { cwd: workdir, timeout, maxBuffer: 10 * 1024 * 1024 },
        (error, stdout, stderr) => {
          resolve({
            stdout: stdout || '',
            stderr: stderr || '',
            exitCode: error?.code ?? 0,
            error: error ? error.message : null,
            workdir: workdir || process.cwd(),
          });
        },
      );
    });
  }),
});
