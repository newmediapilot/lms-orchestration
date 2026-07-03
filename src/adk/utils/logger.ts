import chalk from 'chalk';

function resolveColor(key: string, fallback: string): (s: string) => string {
  const name = process.env[key] ?? fallback;
  const c = (chalk as any)[name];
  return typeof c === 'function' ? c : chalk.cyan;
}

const SPINNERS = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
const MAX_JSON = 5000;

class Logger {
  private interval: ReturnType<typeof setInterval> | null = null;
  private text = '';
  private started = 0;
  private colors = {
    thinking: resolveColor('COLOR_THINKING', 'cyan'),
    tool: resolveColor('COLOR_TOOL', 'yellow'),
    toolResult: resolveColor('COLOR_TOOL_RESULT', 'green'),
    model: resolveColor('COLOR_MODEL', 'magenta'),
    error: resolveColor('COLOR_ERROR', 'red'),
  };

  spinner(text: string, color?: (s: string) => string) {
    this.stop();
    this.text = text;
    this.started = Date.now();
    const c = color ?? this.colors.thinking;
    let i = 0;
    this.interval = setInterval(() => {
      const sec = ((Date.now() - this.started) / 1000).toFixed(1);
      process.stderr.write(`\r${c(SPINNERS[i])} ${c(`${text} ${sec}s`)}`);
      i = (i + 1) % SPINNERS.length;
    }, 80);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
      process.stderr.write('\r\x1b[K');
    }
  }

  section(label: string, color?: (s: string) => string) {
    this.stop();
    console.error((color ?? chalk.cyan)(`\n━━━ ${label} ━━━`));
  }

  dim(text: string) {
    this.stop();
    console.error(chalk.dim(text));
  }

  write(text: string, color?: (s: string) => string) {
    process.stderr.write(color ? color(text) : text);
  }

  thinking(text: string) {
    this.stop();
    console.error(this.colors.thinking(text));
  }

  toolCall(name: string, args: unknown) {
    this.section(`TOOL CALL  ${name}`, this.colors.tool);
    console.error(chalk.dim(JSON.stringify(args, null, 2)));
  }

  toolResult(name: string, result: unknown) {
    this.section(`TOOL RESULT  ${name}`, this.colors.toolResult);
    const json = JSON.stringify(result, null, 2);
    const out = json.length > MAX_JSON ? json.slice(0, MAX_JSON) + chalk.dim(`\n… (${json.length - MAX_JSON} more)`) : json;
    console.error(this.colors.toolResult(out));
  }

  model(text: string) {
    this.stop();
    console.error(this.colors.model(text));
  }

  error(text: string) {
    this.stop();
    console.error(this.colors.error(text));
  }

  json(label: string, data: unknown, color?: (s: string) => string) {
    this.section(label, color);
    console.error(JSON.stringify(data, null, 2));
  }
}

export const logger = new Logger();

export function withToolLogging<T extends (...args: any[]) => any>(name: string, fn: T): T {
  return (async (...args: any[]) => {
    logger.stop();
    logger.section(`TOOL  ${name}`, logger['colors'].tool);
    console.error(JSON.stringify(args[0], null, 2));
    const start = Date.now();
    logger.spinner(`Calling ${name}...`, logger['colors'].tool);
    try {
      const result = await fn(...args);
      logger.stop();
      const elapsed = ((Date.now() - start) / 1000).toFixed(1);
      logger.section(`TOOL  ${name}  (${elapsed}s)`, logger['colors'].toolResult);
      const json = JSON.stringify(result, null, 2);
      const out = json.length > 5000 ? json.slice(0, 5000) + chalk.dim(`\n… (${json.length - 5000} more)`) : json;
      console.error(logger['colors'].toolResult(out));
      return result;
    } catch (err) {
      logger.stop();
      const elapsed = ((Date.now() - start) / 1000).toFixed(1);
      logger.error(`${name} failed after ${elapsed}s: ${err instanceof Error ? err.message : String(err)}`);
      throw err;
    }
  }) as T;
}
