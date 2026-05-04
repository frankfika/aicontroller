#!/usr/bin/env node
import { chromium } from 'playwright';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const assetsDir = join(__dirname, '..', 'docs', 'assets');
const BASE_URL = 'http://localhost:5173';

if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();

  // 1. Home page - default view
  console.log('📸 Capturing home page...');
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await sleep(3000);
  await page.screenshot({ path: join(assetsDir, 'home.png'), type: 'png' });
  console.log('✅ home.png');

  // 2. Expand a service card to show details
  console.log('📸 Capturing expanded service detail...');
  const expandBtns = await page.locator('button[title="Show details"]').all();
  if (expandBtns.length > 0) {
    await expandBtns[0].click();
    await sleep(500);
  }
  if (expandBtns.length > 1) {
    await expandBtns[1].click();
    await sleep(500);
  }
  await page.screenshot({ path: join(assetsDir, 'details.png'), type: 'png' });
  console.log('✅ details.png');

  // 3. Click a service to show logs
  console.log('📸 Capturing log viewer...');
  const serviceNames = await page.locator('.font-medium.text-sm.text-zinc-900').all();
  if (serviceNames.length > 0) {
    await serviceNames[0].click();
    await sleep(1500);
  }
  await page.screenshot({ path: join(assetsDir, 'logs.png'), type: 'png' });
  console.log('✅ logs.png');

  // 4. Click edit button to show config editor
  console.log('📸 Capturing config editor...');
  const editBtns = await page.locator('button[title="Edit configuration"]').all();
  if (editBtns.length > 0) {
    await editBtns[0].click();
    await sleep(1000);
  }
  await page.screenshot({ path: join(assetsDir, 'config.png'), type: 'png' });
  console.log('✅ config.png');

  await browser.close();
  console.log(`\n🎉 All screenshots saved to ${assetsDir}`);
}

main().catch(console.error);
