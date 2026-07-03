import { FunctionTool } from '@google/adk';
import { withToolLogging } from '../utils/logger.js';
import { newPage } from '../utils/browser.js';

export const webSearch = new FunctionTool({
  name: 'web_search',
  description: 'Search the web for current information using Bing. Returns titles, URLs, and snippets.',
  parameters: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Search query' },
      count: { type: 'number', description: 'Number of results (1-10, default 5)' },
    },
    required: ['query'],
  } as any,
  execute: withToolLogging('web_search', async (input: unknown) => {
    const { query, count = 5 } = input as { query: string; count?: number };
    const page = await newPage();
    try {
      await page.goto(`https://www.bing.com/search?q=${encodeURIComponent(query)}`, {
        waitUntil: 'domcontentloaded',
        timeout: 20000,
      });
      const results = await page.evaluate((maxCount) => {
        const items: { title: string; url: string; snippet: string }[] = [];
        const els = document.querySelectorAll('.b_algo');
        for (const el of els) {
          if (items.length >= maxCount) break;
          const a = el.querySelector('h2 a') as HTMLAnchorElement | null;
          const title = a?.textContent?.trim() ?? '';
          const url = a?.href ?? '';
          const snippet = el.querySelector('.b_caption p')?.textContent?.trim() ?? '';
          if (title) items.push({ title, url, snippet });
        }
        return items;
      }, count);
      const resolvedResults = results.map(item => {
  let finalUrl = item.url;
  const match = finalUrl.match(/u=([^&]+)/i);
  if (match) {
    try {
      finalUrl = Buffer.from(match[1], 'base64').toString('utf-8');
    } catch {
      // leave as is if decoding fails
    }
  }
  return { ...item, url: finalUrl };
});
return { results: resolvedResults };
    } finally {
      await page.close();
    }
  }),
});
