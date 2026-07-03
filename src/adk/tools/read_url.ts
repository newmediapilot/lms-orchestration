import { FunctionTool } from '@google/adk';
import { withToolLogging } from '../utils/logger.js';
import { newPage } from '../utils/browser.js';

export const readUrl = new FunctionTool({
  name: 'read_url',
  description: 'Fetch a URL and return its visible text content (HTML stripped, JS rendered). Use to read articles, documentation, APIs, or any web page.',
  parameters: {
    type: 'object',
    properties: {
      url: { type: 'string', description: 'Full URL to fetch (including https://)' },
      maxLength: { type: 'number', description: 'Max characters to return (default: 10000)' },
    },
    required: ['url'],
  } as any,
  execute: withToolLogging('read_url', async (input: unknown) => {
    const { url, maxLength = 10000 } = input as { url: string; maxLength?: number };
    const page = await newPage();
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
      const text = await page.evaluate((maxLen) => {
        const clone = document.body.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('script, style, nav, footer, header, aside, iframe, svg, noscript').forEach(el => el.remove());
        const text = clone.textContent?.replace(/\s+/g, ' ').trim() ?? '';
        return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
      }, maxLength);
      return { url, text, length: text.length };
    } finally {
      await page.close();
    }
  }),
});
