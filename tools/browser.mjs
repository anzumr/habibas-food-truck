// Playwright's Chromium: from this project if installed (npm i -D playwright && npx playwright install chromium), else the machine's copy.
import { createRequire } from 'node:module';
const from = (p) => { try { return createRequire(p)('playwright'); } catch { return null; } }, pw = from(import.meta.url) || from('/opt/');
if (!pw) throw new Error('These tools need Playwright: npm i -D playwright && npx playwright install chromium');
export const { chromium } = pw;
