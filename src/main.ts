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
    }
  }

  rl.close();
}

main().catch(err => {
  logger.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
