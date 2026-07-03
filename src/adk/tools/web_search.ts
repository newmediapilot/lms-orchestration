import { FunctionTool } from '@google/adk';
import * as cheerio from 'cheerio';
import axios from 'axios';
import { withToolLogging } from '../utils/logger.js';

export const webSearch = new FunctionTool({
  name: 'web_search',
  description: 'Search the web for current information using DuckDuckGo. Returns titles, URLs, and snippets.',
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
    const { data } = await axios.get('https://html.duckduckgo.com/html/', {
      params: { q: query },
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    });
    const $ = cheerio.load(data);
    const results: { title: string; url: string; snippet: string }[] = [];
    $('.result').each((_, el) => {
      if (results.length >= count) return false;
      const title = $(el).find('.result__title').text().trim();
      const url = $(el).find('.result__url').attr('href') ?? '';
      const snippet = $(el).find('.result__snippet').text().trim();
      if (title) results.push({ title, url, snippet });
    });
    return { results };
  }),
});
