import { FunctionTool } from '@google/adk';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { withToolLogging } from '../utils/logger.js';

export const fileTool = new FunctionTool({
  name: 'file',
  description: 'Read, write, append, list, or get metadata for files and directories. All paths are relative to the project root.',
  parameters: {
    type: 'object',
    properties: {
      action: {
        type: 'string',
        enum: ['read', 'write', 'append', 'list', 'info'],
        description: 'read (get file contents), write (create/overwrite), append (add to end), list (directory contents), info (size, permissions, type)',
      },
      path: { type: 'string', description: 'File or directory path relative to project root' },
      content: { type: 'string', description: 'Content to write/append (required for write and append)' },
    },
    required: ['action', 'path'],
  } as any,
  execute: withToolLogging('file', async (input: unknown) => {
    const { action, path: filePath, content } = input as { action: string; path: string; content?: string };
    const cwd = process.cwd();
    const fullPath = path.resolve(cwd, filePath);

    try {
      switch (action) {
        case 'read': {
          const exists = await fs.stat(fullPath).then(() => true).catch(() => false);
          if (!exists) return { error: `File not found: ${filePath}`, path: filePath };
          const data = await fs.readFile(fullPath, 'utf-8');
          return { path: filePath, content: data, size: data.length, truncated: false };
        }
        case 'write': {
          const dir = path.dirname(fullPath);
          await fs.mkdir(dir, { recursive: true });
          await fs.writeFile(fullPath, content ?? '', 'utf-8');
          return { path: filePath, written: true, size: (content ?? '').length };
        }
        case 'append': {
          await fs.mkdir(path.dirname(fullPath), { recursive: true });
          await fs.appendFile(fullPath, content ?? '', 'utf-8');
          return { path: filePath, appended: true, size: (content ?? '').length };
        }
        case 'list': {
          const exists = await fs.stat(fullPath).then(() => true).catch(() => false);
          if (!exists) return { error: `Directory not found: ${filePath}`, path: filePath };
          const entries = await fs.readdir(fullPath, { withFileTypes: true });
          const items = entries.map(e => ({
            name: e.name,
            type: e.isDirectory() ? 'directory' : 'file',
            isDirectory: e.isDirectory(),
          }));
          return { path: filePath, items, count: items.length };
        }
        case 'info': {
          const exists = await fs.stat(fullPath).then(() => true).catch(() => false);
          if (!exists) return { error: `Not found: ${filePath}`, path: filePath };
          const stat = await fs.stat(fullPath);
          return {
            path: filePath,
            size: stat.size,
            isDirectory: stat.isDirectory(),
            isFile: stat.isFile(),
            created: stat.birthtime,
            modified: stat.mtime,
            mode: stat.mode.toString(8),
          };
        }
        default:
          return { error: `Unknown action: ${action}. Use read, write, append, list, or info.` };
      }
    } catch (err) {
      return { error: err instanceof Error ? err.message : String(err), path: filePath };
    }
  }),
});
