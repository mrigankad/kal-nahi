import { join } from 'node:path';
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { chromium, type BrowserContext } from 'playwright-core';
import { isPublic } from './rules';
import { searchWeb } from './search';
import type { Web } from './types';

const HOME = new BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16]] as const) HOME.addSubnet(a, n);
for (const [a, n] of [['::1', 128], ['fc00::', 7], ['fe80::', 10], ['::ffff:0:0', 96]] as const) HOME.addSubnet(a, n, 'ipv6');
/** A public name can still point at a home router, so the address behind it is looked at too. */
async function reallyPublic(url: string) {
  if (!isPublic(url)) return false;
  const found = await lookup(new URL(url).hostname, { all: true }).catch(() => []);
  return found.length > 0 && found.every((f) => !HOME.check(f.address, isIP(f.address) === 6 ? 'ipv6' : 'ipv4'));
}

/** Sarvam finds the pages. This opens them, in a Chrome window of its own with no sign-ins. It can read. It cannot fill in or send anything. */
export function browser(dir: string, show: boolean): Web {
  let opening: Promise<BrowserContext> | null = null;
  const open = () => (opening ??= chromium.launchPersistentContext(join(dir, 'browser'), { channel: 'chrome', headless: !show, acceptDownloads: false, viewport: { width: 1280, height: 800 }, locale: 'en-IN' })
    .then(async (c) => {
      // Reading only: nothing is posted, and nothing on this computer or the home network is touched.
      await c.route('**/*', (r) => (r.request().method() === 'GET' && (/^(?:data|blob):/.test(r.request().url()) || isPublic(r.request().url())) ? r.continue() : r.abort()));
      c.on('close', () => { opening = null; });
      return c;
    }).catch((e) => { opening = null; throw e; }));
  async function visit<T>(url: string, read: (p: Awaited<ReturnType<BrowserContext['newPage']>>) => Promise<T>) {
    if (!(await reallyPublic(url))) throw new Error('that address is not a public page');
    const page = await (await open()).newPage();
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20_000 });
      if (!(await reallyPublic(page.url()))) throw new Error('that address is not a public page');
      await page.waitForTimeout(show ? 1800 : 600);
      return await read(page);
    } finally { await page.close().catch(() => {}); }
  }
  return {
    search: searchWeb,
    open: (url) => visit(url, async (p) => ({ title: (await p.title()).slice(0, 120), text: (await p.innerText('body')).replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').slice(0, 6000) })),
    close: async () => { const c = await opening?.catch(() => null); await c?.close(); },
  };
}
