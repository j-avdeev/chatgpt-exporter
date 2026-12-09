// End-to-end test against the live chatgpt.com (logged-out guest chat).
//
// Loads the built extension from dist/, starts a short conversation, then
// checks message detection, selection (filters, panel and page checkboxes)
// and export to every format. Exported files and screenshots are written to
// test-results/e2e/.
//
//   npm run test:e2e            (builds first)
//   node tests/e2e/chatgpt.e2e.mjs [extensionDir] [outputDir]
//
// Needs network access and a headed browser; ChatGPT answers vary, so prompts
// ask for fixed content. Requires `npx playwright install chromium` once.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ext = path.resolve(process.argv[2] || path.join(root, 'dist'));
const out = path.resolve(process.argv[3] || path.join(root, 'test-results', 'e2e'));
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
};

const ctx = await chromium.launchPersistentContext(path.join(out, 'profile'), {
  headless: false,
  channel: 'chromium',
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
  viewport: { width: 1400, height: 900 },
});

let [worker] = ctx.serviceWorkers();
if (!worker) worker = await ctx.waitForEvent('serviceworker');
// Test hook: capture exported files and skip the native Save As dialog.
await worker.evaluate(() => {
  globalThis.__captured = [];
  const original = chrome.downloads.download.bind(chrome.downloads);
  chrome.downloads.download = (options, callback) => {
    globalThis.__captured.push({ filename: options.filename, url: options.url, saveAs: options.saveAs });
    return original({ ...options, saveAs: false }, callback);
  };
});

const page = ctx.pages()[0] || await ctx.newPage();
const logs = [];
const dialogs = [];
page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`));
page.on('dialog', async d => { dialogs.push(d.message()); await d.dismiss(); });

await page.goto('https://chatgpt.com/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(6000);
const rej = page.getByRole('button', { name: /reject non-essential/i });
if (await rej.count()) await rej.first().click();

const editor = page.locator('textarea:visible, [contenteditable="true"]:visible, [role="textbox"]:visible').first();
await editor.waitFor({ timeout: 30000 });

async function ask(text) {
  await editor.click();
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(3000);
  for (let i = 0; i < 90; i++) {
    if (!await page.locator('[data-testid="stop-button"], [aria-label*="Stop" i]').count()) break;
    await page.waitForTimeout(1000);
  }
  await page.waitForTimeout(2500);
}

// 1. Build a conversation
await ask('Answer with: a heading "Fruits", a markdown table with 2 rows (name, color), and a python code block defining a function greet() whose body is indented and prints hello.');
await ask('Now give one sentence about apples.');
await page.screenshot({ path: path.join(out, '01-conversation.png') });

// 2. Messages detected and checkboxes injected
const dom = await page.evaluate(() => ({
  messages: document.querySelectorAll('[data-message-role], [data-message-author-role]').length,
  checkboxes: document.querySelectorAll('.cpe-checkbox').length,
  checked: Array.from(document.querySelectorAll('.cpe-checkbox')).filter(c => c.checked).length,
}));
check('ChatGPT messages present', dom.messages === 4, `${dom.messages} message nodes`);
check('checkbox on every message', dom.checkboxes === dom.messages, `${dom.checkboxes} checkboxes`);
check('answers pre-selected by default', dom.checked === 2, `${dom.checked} checked`);
const overlap = await page.evaluate(() => Array.from(document.querySelectorAll('[data-message-role="user"]')).map(n => {
  const a = n.querySelector('.cpe-checkbox')?.getBoundingClientRect();
  const b = n.querySelector('[data-user-message-bubble]')?.getBoundingClientRect();
  return a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}));
check('checkbox does not cover user bubble', overlap.every(v => v === false), JSON.stringify(overlap));

// 3. Selection panel
await page.click('#cpe-panel-btn');
await page.waitForTimeout(500);
const panelOpen = await page.locator('#cpe-selection-panel.open').count();
check('selection panel opens', panelOpen === 1);
const panelState = async () => page.evaluate(() => ({
  count: document.querySelector('#cpe-panel-count')?.innerText,
  rows: Array.from(document.querySelectorAll('.cpe-panel-message')).map(r => ({
    checked: r.querySelector('input').checked,
    role: r.querySelector('.cpe-panel-role').innerText,
    preview: r.querySelector('.cpe-panel-preview').innerText.slice(0, 60),
  })),
}));
let st = await panelState();
fs.writeFileSync(path.join(out, 'panel.json'), JSON.stringify(st, null, 2));
check('panel lists all messages', st.rows.length === 4, `count=${st.count}`);
check('panel roles U/AI/U/AI', st.rows.map(r => r.role).join(',') === 'U,AI,U,AI', st.rows.map(r => r.role).join(','));
check('panel previews non-empty', st.rows.every(r => r.preview && r.preview !== '(empty message)'), st.rows.map(r => r.preview).join(' | '));
await page.screenshot({ path: path.join(out, '02-panel.png') });

const flt = async (action, expect) => {
  await page.click(`#cpe-selection-panel [data-action="${action}"]`);
  await page.waitForTimeout(300);
  const s = await panelState();
  const live = await page.evaluate(() => Array.from(document.querySelectorAll('.cpe-checkbox')).map(c => c.checked ? 1 : 0).join(''));
  const got = s.rows.map(r => r.checked ? 1 : 0).join('');
  check(`filter "${action}"`, got === expect && live === expect, `panel=${got} page=${live} count=${s.count}`);
};
await flt('all', '1111');
await flt('questions', '1010');
await flt('answers', '0101');
await flt('none', '0000');

// Manual selection from the panel, and from the in-page checkbox
await page.locator('.cpe-panel-message input').nth(0).click();
await page.waitForTimeout(300);
await page.click('#cpe-selection-panel [data-action="close"]');
await page.locator('.cpe-checkbox').nth(3).scrollIntoViewIfNeeded();
await page.locator('.cpe-checkbox').nth(3).click();
await page.click('#cpe-panel-btn');
await page.waitForTimeout(300);
st = await panelState();
check('manual selection (panel + page checkbox)', st.rows.map(r => r.checked ? 1 : 0).join('') === '1001', `count=${st.count}`);

// Expand toggle
await page.click('#cpe-selection-panel [data-action="expand"]');
check('expand toggles', await page.locator('.cpe-panel-message.expanded').count() === 4);
await page.click('#cpe-selection-panel [data-action="expand"]');

// Export everything for the format tests
await flt('all', '1111');

const captured = async () => worker.evaluate(() => globalThis.__captured.length);
const takeLast = async () => worker.evaluate(() => globalThis.__captured.at(-1));
const save = (item) => {
  const b64 = item.url.split(',')[1];
  const file = path.join(out, 'exports', path.basename(item.filename));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  return file;
};
const closeSuccess = async () => {
  const ok = await page.locator('#cpe-success-overlay').count();
  if (ok) await page.click('#cpe-success-overlay .cpe-success-close');
  await page.waitForTimeout(300);
  return ok;
};

async function exportFormat(format, timeout = 20000) {
  const before = await captured();
  if (!await page.locator('#cpe-selection-panel.open').count()) await page.click('#cpe-panel-btn');
  await page.selectOption('#cpe-output-format', format);
  await page.click('#cpe-selection-panel [data-action="export"]');
  if (format === 'PDF') {
    await page.waitForSelector('#cpe-modal-export', { timeout: 5000 });
    await page.screenshot({ path: path.join(out, '03-pdf-modal.png') });
    await page.click('#cpe-modal-export');
  }
  const start = Date.now();
  while (await captured() === before && Date.now() - start < timeout) await page.waitForTimeout(300);
  if (await captured() === before) return null;
  await page.waitForTimeout(500);
  const item = await takeLast();
  const success = await page.locator('#cpe-success-overlay').count();
  if (format === 'PDF') await page.screenshot({ path: path.join(out, '04-success.png') });
  await closeSuccess();
  return { file: save(item), item, success };
}

const exports = {};
for (const format of ['CSV', 'JSON', 'TEXT', 'MARKDOWN', 'PNG', 'PDF']) {
  const r = await exportFormat(format, format === 'PDF' ? 90000 : 20000);
  exports[format] = r;
  check(`export ${format}: file produced`, !!r, r ? `${path.basename(r.file)} ${fs.statSync(r.file).size} B, saveAs=${r.item.saveAs}` : `dialogs: ${dialogs.join(' / ')}`);
  if (r) check(`export ${format}: success modal`, r.success === 1);
}

// Content checks
const read = f => exports[f] && fs.readFileSync(exports[f].file, 'utf8');
const md = read('MARKDOWN');
if (md) {
  check('MD: 4 sections', (md.match(/^## /gm) || []).length === 4);
  check('MD: has apples sentence', /apple/i.test(md));
  check('MD: code fence with language', /```python\n/.test(md), (md.match(/```\w*/g) || []).join(' '));
  check('MD: code indentation preserved', /\n[ \t]+print\(/.test(md));
  check('MD: table rendered', /\| *Name *\| *Color *\|\n\| *--- *\| *--- *\|/i.test(md));
  check('MD: heading rendered', /^#{1,6} Fruits$/m.test(md));
  check('MD: no stray "Copy code"/"ChatGPT said"', !/Copy code|ChatGPT said|You said/i.test(md));
}
const json = read('JSON');
if (json) {
  const j = JSON.parse(json);
  check('JSON: 4 messages with roles', j.messages.length === 4 && j.messages.map(m => m.role).join() === 'user,assistant,user,assistant', j.messages.map(m => m.role).join());
  check('JSON: texts non-empty', j.messages.every(m => m.text.length > 0));
}
const csv = read('CSV');
if (csv) check('CSV: header + rows', csv.startsWith('"index","role","timestamp","text"') && (csv.match(/^"\d+","(user|assistant)"/gm) || []).length === 4);
const txt = read('TEXT');
if (txt) check('TEXT: 4 blocks', (txt.match(/^(Question|Answer) \d+$/gm) || []).length === 4);
if (exports.PNG) check('PNG: valid signature', fs.readFileSync(exports.PNG.file).subarray(1, 4).toString() === 'PNG');
if (exports.PDF) {
  const buf = fs.readFileSync(exports.PDF.file);
  check('PDF: valid header', buf.subarray(0, 5).toString() === '%PDF-');
}

check('no alert dialogs', dialogs.length === 0, dialogs.join(' / '));
const errs = logs.filter(l => /CPE|pageerror/.test(l));
fs.writeFileSync(path.join(out, 'console.txt'), logs.join('\n'));
check('no CPE errors in console', !errs.some(l => /error|fail/i.test(l)), errs.join(' / ').slice(0, 300));

fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));
const passed = results.filter(r => r.ok).length;
console.log(`\n${passed}/${results.length} passed — artifacts in ${out}`);
await ctx.close();
process.exit(passed === results.length ? 0 : 1);
