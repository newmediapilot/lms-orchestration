import { FunctionTool } from '@google/adk';
import { withToolLogging } from '../utils/logger.js';
import { execSync } from 'node:child_process';
import * as path from 'node:path';

const repoDir = path.join(process.cwd(), 'node_modules', '.lms-orchestration');

export const gitLog = new FunctionTool({
  name: 'git_log',
  description: 'Return the latest git commits (hash, author, message).',
  parameters: {
    type: 'object',
    properties: {
      last: { type: 'number', description: 'Number of recent commits (default 10)' },
    },
    required: [],
  } as any,
  execute: withToolLogging('git_log', async (input: unknown) => {
    const { last = 10 } = input as { last?: number };
    const raw = execSync(`git log --pretty=format:'%H|%an|%s' -n ${last}`, { cwd: repoDir })
      .toString()
      .trim();
    const commits = raw
      .split('\n')
      .filter(Boolean)
      .map(l => {
        const [hash, author, subject] = l.split('|');
        return { hash, author, subject };
      });
    return { commits };
  }),
});