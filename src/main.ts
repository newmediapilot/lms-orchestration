import 'dotenv/config';
import chalk from 'chalk';
import * as readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import {
  Runner,
  InMemoryArtifactService,
  InMemoryMemoryService,
  InMemorySessionService,
  LogLevel,
  setLogLevel,
} from '@google/adk';
import { rootAgent } from './adk/agent.js';
import { logger } from './adk/utils/logger.js';
import { renderMd } from './adk/utils/md.js';
import * as os from 'node:os';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execSync } from 'node:child_process';

function resolveColor(key: string, fallback: string): (s: string) => string {
  const name = process.env[key] ?? fallback;
  const c = (chalk as any)[name];
  return typeof c === 'function' ? c : chalk.cyan;
}

const colors = {
  user: resolveColor('COLOR_USER', 'blue'),
  model: resolveColor('COLOR_MODEL', 'magenta'),
};

async function main() {
  setLogLevel(LogLevel.ERROR);

  const sessionService = new InMemorySessionService();
  const session = await sessionService.createSession({
    appName: rootAgent.name,
    userId: 'user',
  });

  const runner = new Runner({
    appName: rootAgent.name,
    agent: rootAgent,
    sessionService,
    artifactService: new InMemoryArtifactService(),
    memoryService: new InMemoryMemoryService(),
  });

  const rl = readline.createInterface({ input: stdin, output: stdout });

  console.error(colors.model(`\n━━━ ${rootAgent.name} ready ━━━\n`));

  while (true) {
    const input = await rl.question(colors.user('\n[user]: '));
    if (!input.trim()) continue;
    if (input === 'exit' || input === 'quit') break;

    for await (const event of runner.runAsync({
      userId: session.userId,
      sessionId: session.id,
      newMessage: { role: 'user', parts: [{ text: input }] },
    })) {
      const parts = event.content?.parts;
      if (!parts || parts.length === 0) continue;

      const text = parts
        .filter((p): p is { text: string } => 'text' in p && typeof p.text === 'string' && p.text.length > 0)
        .map(p => p.text)
        .join('');

      if (!text) continue;

      const author = event.author ?? 'system';
      const color = author === 'user' ? colors.user : colors.model;
      const output = author === 'user' ? text : renderMd(text);
      logger.stop();
             console.error(color(`\n[${author}]: ${output}`));
       const totalMemory = os.totalmem();
       const freeMemory = os.freemem();
       const usedMemory = totalMemory - freeMemory;
       console.error(chalk.bgWhite.black(`Memory: ${(usedMemory / 1024 / 1024).toFixed(1)} MB (${(usedMemory / totalMemory * 100).toFixed(1)}%) used, ${(freeMemory / 1024 / 1024).toFixed(1)} MB (${(freeMemory / totalMemory * 100).toFixed(1)}%) free of ${(totalMemory / 1024 / 1024).toFixed(1)} MB total`));
    }
  }

  rl.close();
}
 
process.on('SIGINT', async () => {
  console.error('Gracefully shutting down...');
  const repoDir = path.join(process.cwd(), 'node_modules', '.lms-orchestration');
  if (fs.existsSync(repoDir)) {
    try {
      execSync('git add .', { cwd: repoDir, stdio: 'inherit' });
      execSync('git commit -m "agent deactivated"', { cwd: repoDir, stdio: 'inherit' });
    } catch (e) {
      // ignore errors if no changes
    }
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const historyDir = path.join(process.cwd(), 'history');
    fs.mkdirSync(historyDir, { recursive: true });
    const archiveName = `lms-orchestration-${ts}.tar`;
    const archivePath = path.join(historyDir, archiveName);
    execSync(`tar -c -f ${archivePath} -C ${repoDir} .`, { cwd: repoDir, stdio: 'inherit' });
    console.error(`Archived repository to ${archivePath}`);
    fs.rmdirSync(repoDir, { recursive: true });
  }
  process.exit(0);
});

main().catch(err => {

  logger.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
