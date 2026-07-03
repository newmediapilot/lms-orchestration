import { FunctionTool } from '@google/adk';
import * as cheerio from 'cheerio';
import axios from 'axios';
import { withToolLogging } from '../utils/logger.js';

export const readUrl = new FunctionTool({
  name: 'read_url',
  description: 'Fetch a URL and return its visible text content (HTML stripped). Use to read articles, documentation, APIs, or any web page.',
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
    const { data } = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      timeout: 15000,
    });
    const $ = cheerio.load(data);
    $('script, style, nav, footer, header, aside, iframe').remove();
    const text = $('body').text().replace(/\s+/g, ' ').trim();
    const truncated = text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
    return { url, text: truncated, length: truncated.length };
  }),
});
