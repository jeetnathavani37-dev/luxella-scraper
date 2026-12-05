const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const TARGETS = JSON.parse(fs.readFileSync(path.join(__dirname, 'targets.json'), 'utf8'));
const STATE_PATH = path.join(__dirname, 'state.json');
const ALERT_PATH = path.join(__dirname, 'alert.json');

// Telegram is optional. If the two secrets are absent the workflow still
// alerts by opening a GitHub issue, which the GitHub mobile app pushes.
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

function loadState() {
  try { return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')); } catch { return {}; }
}

async function tg(text) {
  if (!TOKEN || !CHAT_ID) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: CHAT_ID, text })
    });
    if (!res.ok) console.error('[tg] failed', res.status);
  } catch (e) {
    console.error('[tg] error', e.message);
  }
}

async function check(page, target) {
  await page.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  // give client-side inventory calls time to resolve
  await page.waitForTimeout(8000);

  const buttonTexts = await page.$$eval(
    'button, [role="button"], [class*="add-to"], [class*="sold"], [class*="outofstock"]',
    els => els.map(e => (e.textContent || '').trim().toLowerCase()).filter(Boolean)
  );
  const body = ((await page.textContent('body')) || '').toLowerCase();

  const soldOut =
    buttonTexts.some(t => t.includes('sold out')) ||
    body.includes('sold out') ||
    body.includes('currently unavailable') ||
    body.includes('notify me when');

  const addToBag = buttonTexts.some(t => t.includes('add to bag') || t.includes('add to cart'));

  let status = 'UNKNOWN';
  if (soldOut) status = 'OUT';
  else if (addToBag) status = 'IN';

  let price = null;
  const m = body.match(/\$[0-9][0-9,]*(?:\.[0-9]{2})?/);
  if (m) price = m[0];

  return { status, price };
}

(async () => {
  const state = loadState();
  const alerts = [];
  let changed = false;

  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
    locale: 'en-US',
    viewport: { width: 1280, height: 900 }
  });
  const page = await ctx.newPage();

  for (const target of TARGETS) {
    let result;
    try {
      result = await check(page, target);
    } catch (err) {
      console.error('check failed for', target.name, err.message);
      continue; // transient failures stay silent
    }

    const prev = state[target.url] || { status: 'UNKNOWN' };
    console.log(`${target.name}: ${prev.status} -> ${result.status} (${result.price || 'no price'})`);

    if (result.status === 'IN' && prev.status !== 'IN') {
      const text =
        `IN STOCK: ${target.name}\n` +
        (result.price ? `Price: ${result.price}\n` : '') +
        `\nOrder now: ${target.url}`;
      alerts.push({ name: target.name, price: result.price, url: target.url, text });
      await tg(text);
    }

    if (result.status !== prev.status || result.price !== prev.price) {
      state[target.url] = { status: result.status, price: result.price, at: new Date().toISOString() };
      changed = true;
    }
  }

  await browser.close();

  if (changed) {
    fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n');
  }
  if (alerts.length) {
    fs.writeFileSync(ALERT_PATH, JSON.stringify(alerts, null, 2) + '\n');
    console.log('ALERT written for', alerts.length, 'item(s)');
  }
})();
