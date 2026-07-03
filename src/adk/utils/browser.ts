import { chromium, Browser, Page, BrowserContext } from 'playwright';

let browser: Browser | null = null;
let context: BrowserContext | null = null;

export async function getBrowser(): Promise<Browser> {
  if (!browser) {
    browser = await chromium.launch({ headless: true });
  }
  return browser;
}

export async function getContext(): Promise<BrowserContext> {
  if (!context) {
    const b = await getBrowser();
    context = await b.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36',
      viewport: { width: 1280, height: 800 },
    });
  }
  return context;
}

export async function newPage(): Promise<Page> {
  const ctx = await getContext();
  return await ctx.newPage();
}

process.on('exit', () => {
  if (browser) {
    browser.close().catch(() => {});
  }
});
