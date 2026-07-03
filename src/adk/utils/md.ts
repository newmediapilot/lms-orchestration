import { marked } from 'marked';
import chalk from 'chalk';

function inline(tokens: any[]): string {
  return tokens.map((t: any) => {
    switch (t.type) {
      case 'text': return t.text;
      case 'strong': return chalk.bold(inline(t.tokens));
      case 'em': return chalk.italic(inline(t.tokens));
      case 'codespan': return chalk.cyan(t.text);
      case 'del': return chalk.dim.strikethrough(inline(t.tokens));
      case 'link': {
        const label = inline(t.tokens);
        return `${chalk.blue(label)} (${chalk.dim(t.href)})`;
      }
      case 'br': return '\n';
      case 'escape': return t.text;
      default: return '';
    }
  }).join('');
}

function renderToken(token: any, indent = ''): string {
  switch (token.type) {
    case 'paragraph':
      return indent + inline(token.tokens) + '\n\n';
    case 'text':
      return indent + inline(token.tokens) + '\n';
    case 'heading':
      return chalk.bold.underline(`${'#'.repeat(token.depth)} ${inline(token.tokens)}`) + '\n\n';
    case 'code':
      return indent + token.text.split('\n').map((l: string) => chalk.dim(`  ${l}`)).join('\n') + '\n\n';
    case 'blockquote':
      return token.tokens.map((t: any) => renderToken(t, indent + '  ')).join('') + '\n';
    case 'list':
      return token.items.map((item: any, i: number) => {
        const prefix = token.ordered ? `${i + 1}. ` : '- ';
        const inner = item.tokens.map((t: any) => renderToken(t, indent + '  ')).join('').trim();
        return indent + chalk.dim(prefix) + inner + '\n';
      }).join('') + '\n';
    case 'hr': return chalk.dim('─'.repeat(40)) + '\n\n';
    case 'space': return '\n';
    case 'table': {
      const rows: any[][] = [token.header, ...token.rows];
      return rows.map((row: any[]) =>
        '| ' + row.map((c: any) => inline(c.tokens).padEnd(20)).join(' | ') + ' |'
      ).join('\n') + '\n\n';
    }
    default: return '';
  }
}

export function renderMd(text: string): string {
  try {
    const tokens = marked.lexer(text);
    return (tokens as any[]).map((t: any) => renderToken(t)).join('').trimEnd();
  } catch {
    return text;
  }
}
