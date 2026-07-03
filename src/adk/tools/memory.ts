import { FunctionTool } from '@google/adk';
import { withToolLogging } from '../utils/logger.js';

const store = new Map<string, string>();

export const memory = new FunctionTool({
  name: 'memory',
  description: 'Read from or write to a persistent key-value memory that persists across the conversation session. Use to remember user preferences, facts, intermediate results, or notes.',
  parameters: {
    type: 'object',
    properties: {
      action: {
        type: 'string',
        enum: ['get', 'set', 'delete', 'list'],
        description: 'Operation: get (read a key), set (write a key), delete (remove a key), list (show all keys)',
      },
      key: { type: 'string', description: 'The memory key' },
      value: { type: 'string', description: 'Value to store (required for set action)' },
    },
    required: ['action'],
  } as any,
  execute: withToolLogging('memory', async (input: unknown) => {
    const { action, key, value } = input as { action: string; key?: string; value?: string };
    switch (action) {
      case 'get':
        if (!key) return { error: 'key is required for get' };
        return { key, value: store.get(key) ?? null, exists: store.has(key) };
      case 'set':
        if (!key) return { error: 'key is required for set' };
        store.set(key, value ?? '');
        return { key, value: value ?? '', stored: true };
      case 'delete':
        if (!key) return { error: 'key is required for delete' };
        store.delete(key);
        return { key, deleted: true };
      case 'list':
        return { keys: Array.from(store.keys()), count: store.size };
      default:
        return { error: `Unknown action: ${action}. Use get, set, delete, or list.` };
    }
  }),
});
