/* Checks the lab build of the web table (make lab-table) in a real browser:
 * the built index.html from a static file server, the rule-set picker, the
 * #ruleset-<id> address, and, given the id of a bundled rule set that sets the
 * Stairwell aside and forbids Fleeing it, going to the Stairwell and being held.
 *
 *   make lab-table && node tools/lab-table-check.cjs [<chosen-rule-set-id>]
 *
 * Needs Playwright where node can find it; nothing here installs it. Each run
 * plays a fresh random seed, and the script answers only one-click questions,
 * so a seed whose Cleanup asks for two cards at once fails the "held" step.
 */
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.join(__dirname, '..', 'design', 'lab', 'page');
/** The id of a bundled rule set with `stairwell: chosen`, to play the Stairwell under; none bundled, none checked. */
const CHOSEN = process.argv[2] || null;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0].split('#')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});
const results = []; const ok = (name, pass, extra = '') => { results.push({ name, pass }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`); };
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/table/index.html`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const failed = []; page.on('requestfailed', (r) => failed.push(r.url())); page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });

  await page.goto(base); await page.waitForSelector('h1');
  ok('built index.html loads from a static server', (await page.textContent('h1')) === 'North vs Up');
  ok('no failed asset request with --base=./', failed.length === 0, failed.join(', '));
  ok('no strip under today\'s rules', (await page.locator('.ruleset-strip').count()) === 0);
  const ids = await page.$$eval('.ruleset-picker option', (os) => os.map((o) => o.value));
  ok('picker lists the bundled rule sets', ids.length >= 2 && ids[0] === 'baseline', ids.join(','));

  for (const id of ids) {
    await page.selectOption('.ruleset-picker select', id);
    await page.waitForTimeout(150);
    const hash = await page.evaluate(() => location.hash);
    const wantHash = id === 'baseline' ? '' : `#ruleset-${id}`;
    const strip = await page.locator('.ruleset-strip').count();
    const start = page.getByRole('button', { name: 'Start Next Turn' });
    const startable = (await start.count()) === 1;
    ok(`picking ${id}: address is "${wantHash}", strip ${id === 'baseline' ? 'absent' : 'present'}, a run is ready`, hash === wantHash && strip === (id === 'baseline' ? 0 : 1) && startable);
    if (id !== CHOSEN) {
      await start.click(); await page.waitForSelector('button[title^="Enter "]');
      await page.locator('button[title^="Enter "]').first().click();
      await page.waitForSelector('button:has-text("End Turn")');
      const hand = await page.locator('[data-zone="red-hand"]').count();
      ok(`picking ${id} starts a game: a room is entered and Red holds 5`, hand === 5, `hand ${hand}`);
    }
  }

  // The hash route, as the lab page's iframe opens it.
  await page.goto('about:blank'); await page.goto(`${base}#ruleset-gs361`); await page.waitForSelector('.ruleset-strip');
  ok('#ruleset-gs361 opens with gs361 selected and its strip shown', (await page.inputValue('.ruleset-picker select')) === 'gs361' && (await page.textContent('.ruleset-strip__mark')) === 'PROPOSED rule set');
  await page.click('.ruleset-strip summary');
  const panel = await page.textContent('.ruleset-strip__panel');
  ok('the panel lists what differs (Pocket Dynamo removed; no rule change)', panel.includes('Pocket Dynamo') && panel.includes("Every rule is the rulebook's") && panel.includes('PROPOSED — not a ruling'));

  await page.goto('about:blank'); await page.goto(`${base}#ruleset-nope`); await page.waitForSelector('h1');
  ok('an unknown #ruleset-<id> says so and plays today\'s rules', (await page.locator('[role=alert]').textContent()).includes('No rule set') && (await page.inputValue('.ruleset-picker select')) === 'baseline');

  if (CHOSEN) {
  // A chosen Stairwell: reachable and playable.
  await page.goto('about:blank'); await page.goto(`${base}#ruleset-${CHOSEN}`); await page.waitForSelector('.ruleset-strip');
  const slotLabel = await page.locator('.slot__label', { hasText: 'Stairwell' }).count();
  const aside = await page.locator('[data-zone="stairwell"]').count();
  ok('the Stairwell slot is on the mat with one card in it', slotLabel === 1 && aside === 1);
  const box = await page.locator('[data-zone="stairwell"]').boundingBox();
  const well = await page.locator('[data-slot="stairwell"]').boundingBox();
  ok('the set-aside Stairwell is drawn inside its slot', !!box && !!well && box.x >= well.x - 2 && box.y >= well.y - 2 && box.x + box.width <= well.x + well.width + 12 && box.y + box.height <= well.y + well.height + 12, JSON.stringify({ box, well }));
  const go = page.getByRole('button', { name: /^Go to the Stairwell: / }).last();
  ok('"Go to the Stairwell" is offered at Turn Start', (await page.getByRole('button', { name: /^Go to the Stairwell: / }).count()) >= 1);
  const name = (await go.textContent()).replace('Go to the Stairwell: ', '');
  await go.click(); await page.waitForSelector('button:has-text("End Turn")');
  ok('going to it makes it the Active Room and draws hands', (await page.textContent('.brief__name')) === name && (await page.locator('[data-zone="red-hand"]').count()) === 5 && (await page.locator('[data-zone="room"]').count()) === 1 && (await page.locator('[data-zone="stairwell"]').count()) === 0);
  ok('the brief says it cannot be Fled', (await page.textContent('.brief__flee')).includes('Cannot be Fled'));
  // Play a card (free ones play on one click; a costed one starts a payment), then end the turn.
  await page.waitForTimeout(1200);
  const zone = () => page.locator('[data-zone="red-play"], [data-zone="gray-play"]').count();
  const before = await zone();
  const first = page.locator('button.sprite--hand.is-clickable').first();
  const firstTitle = await first.getAttribute('title');
  await first.click(); await page.waitForTimeout(400);
  for (let n = 0; n < 4 && (await zone()) === before; n++) { await page.locator('button.sprite--hand[title^="Discard "]').nth(n).click(); await page.waitForTimeout(400); }
  const after = await page.locator('[data-zone="red-play"], [data-zone="gray-play"]').count();
  ok('a card can be played against the Stairwell', after === before + 1, `${firstTitle}: play zone ${before} -> ${after}`);
  await page.getByRole('button', { name: 'End Turn' }).click(); await page.waitForTimeout(300);
  // payFleeAndStay: answer the Exhausts the Flee line asks for, then the Stairwell is held.
  for (let i = 0; i < 12; i++) {
    if (await page.getByRole('button', { name: 'Start Next Turn' }).count()) break;
    const answer = page.locator('.dock button:not([disabled])').first();
    if (!(await answer.count())) break;
    await answer.click(); await page.waitForTimeout(200);
  }
  await page.waitForTimeout(600);
  const held = await page.locator('.slot__label', { hasText: 'Still facing' }).count();
  ok('with no challenge met the Stairwell is held: "Still facing", in the slot', held === 1 && (await page.locator('[data-zone="stairwell"]').count()) === 1, await page.locator('.dock').innerText().catch(() => ''));
  if (await page.getByRole('button', { name: 'Start Next Turn' }).count()) {
    await page.getByRole('button', { name: 'Start Next Turn' }).click(); await page.waitForTimeout(300);
    // A Bad Stuff card taken as the price may ask something at Turn Start: answer it.
    for (let i = 0; i < 8 && !(await page.getByRole('button', { name: 'End Turn' }).count()); i++) { console.log('  turn-start question:', (await page.locator('.dock').innerText()).replace(/\n/g, ' / ').slice(0, 160)); await page.locator('.dock button:not([disabled])').first().click(); await page.waitForTimeout(300); }
    await page.waitForSelector('button:has-text("End Turn")');
    ok('the next turn faces it again with no rooms revealed', (await page.textContent('.brief__name')) === name && (await page.locator('[data-zone="revealed"]').count()) === 0);
  }
  } else {
    console.log('SKIP  the chosen-Stairwell checks: pass the id of a bundled rule set with stairwell: chosen');
  }
  ok('no page error or console error in the whole session', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close(); server.close();
  const bad = results.filter((r) => !r.pass).length; console.log(`${results.length - bad}/${results.length} passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
