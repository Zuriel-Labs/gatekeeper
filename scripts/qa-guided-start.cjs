// NODE_PATH=<deps>/node_modules node scripts/qa-guided-start.cjs ORIGIN EVIDENCE
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const [origin, out] = process.argv.slice(2);
const home = new URL('/gatekeeper/', origin), guide = new URL('get-started.html', home);
assert(['localhost', '127.0.0.1', '[::1]'].includes(home.hostname));
fs.mkdirSync(out, {recursive:true});
const apps = ['Drive', 'Gmail', 'Calendar', 'Forms', 'Apps Script'];

async function check(page, row) {
  const errors = [], main = page.getByRole('main'), step = page.locator('[data-step]:visible');
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => new URL(r.request().url()).origin === home.origin ? r.continue() : r.abort());
  page.setDefaultTimeout(3500);
  const activate = el => row.touch ? el.tap() : el.click();
  const action = (scope, name) => scope.getByRole('link', {name, exact:true}).or(scope.getByRole('button', {name, exact:true}));
  const shot = name => page.screenshot({path:path.join(out, `${row.width}-${name}.png`)});
  // Keep outgoing frames across full-page loads. Sample rendered opacity, not just CSS rules.
  await page.addInitScript(() => {
    window.framesQA = [];
    const frame = () => {
      const m = document.querySelector('main');
      if (m) window.framesQA.push([location.href, Number(getComputedStyle(m).opacity), ...m.getAnimations().map(a => a.effect.getTiming().duration)]);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    addEventListener('pagehide', () => sessionStorage.setItem('oldFramesQA', JSON.stringify(window.framesQA)));
  });
  const ready = () => page.waitForFunction(() => {
    const frames = window.framesQA.slice(-2);
    return frames.length === 2 && frames.every(([url, opacity]) => url === location.href && opacity === 1);
  });
  async function nav(el, target, label, key=false) {
    const from = page.url();
    await page.evaluate(() => { window.framesQA = []; sessionStorage.removeItem('oldFramesQA'); });
    if (key && !row.touch) { await el.focus(); await page.keyboard.press('Enter'); } else await activate(el);
    await page.waitForURL(target); await ready();
    const frames = await page.evaluate(() => [...JSON.parse(sessionStorage.getItem('oldFramesQA') || '[]'), ...window.framesQA]);
    if (row.motion === 'reduce') assert(frames.every(([,a]) => a === 1), `${label}: reduced motion faded`);
    else for (const [url, direction] of [[from, -1], [page.url(), 1]]) {
      const fading = frames.filter(([u,a]) => u === url && a > 0 && a < 1);
      assert(fading.length >= 2 && direction * (fading.at(-1)[1] - fading[0][1]) > 0.5, `${label}: missing ${direction < 0 ? 'outgoing' : 'incoming'} fade on ${url}`);
      assert(fading.some(([, , ...durations]) => durations.includes(500)), `${label}: expected half-second fade`);
    }
    row.transitions.push(label);
  }
  async function view() {
    await step.waitFor(); assert.equal(await step.count(), 1);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${page.url()}`);
    return step.getAttribute('data-step');
  }
  async function move(name) {
    const before = await view(); await activate(action(step, name));
    await page.waitForFunction(n => !document.querySelector(`[data-step="${n}"]`)?.getClientRects().length, before);
    await ready(); return view();
  }
  function verifyPrompt(text) {
    for (const pattern of [/service running:.*health/i, /Google connected:.*auth/i, /health does not prove/i, /agent task verified:.*(?:runtime|actual agent profile).*dedicated.*(?:safe|scoped|narrow)/i, /evidence/i, /reason|why/i, /discovery.*do(?:es)? not prove/i, /don[’']t test writes|no unauthorized write/i]) assert.match(text, pattern);
  }
  async function copy(block, deny=false) {
    const frame = block.locator('..'), button = frame.getByRole('button', {name:/copy/i}), icon = button.locator('.check');
    const text = await block.textContent(), url = page.url();
    assert.equal((await button.innerText()).trim(), '', 'Copy must be icon-only');
    await page.evaluate(() => { window.framesQA = []; return navigator.clipboard.writeText('QA sentinel'); });
    if (deny) await page.evaluate(() => Object.defineProperty(navigator.clipboard, 'writeText', {configurable:true,
      value: () => new Promise((_,reject) => { window.denyQA = () => reject(new DOMException('Denied','NotAllowedError')); })}));
    await activate(button);
    if (deny) {
      await page.waitForFunction(() => typeof window.denyQA === 'function');
      assert(!(await icon.isVisible()), 'Copy acknowledged before the clipboard settled');
      await page.evaluate(() => window.denyQA());
      await frame.getByRole('status').filter({hasText:/select|fail|denied|unable/i}).waitFor();
      assert(!(await icon.isVisible())); assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'QA sentinel');
      await page.evaluate(() => delete navigator.clipboard.writeText);
    } else {
      await frame.getByRole('status').getByText('Copied', {exact:true}).waitFor();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), text);
      assert(await icon.isVisible()); const [r,g,b] = await icon.evaluate(e => getComputedStyle(e).stroke.match(/\d+/g).map(Number));
      assert(g > r && g > b, 'Copy success check must be green'); row.copies++;
    }
    await ready(); assert.equal(page.url(), url); assert(await page.evaluate(() => window.framesQA.every(([,a]) => a === 1)), 'Copy faded the page');
    return text;
  }
  await page.goto(home.href); await ready();
  await nav(action(main, /^Browse Reference$/i), home.href + '#reference', 'same-page anchor');
  await page.goBack(); await page.waitForURL(home.href); await ready();
  await nav(action(main, 'Get Started'), guide.href, 'cross-page entry');
  assert.equal(await view(), 'start'); await shot('choice');
  await nav(action(step, 'Manual'), guide.href + '#manual', 'manual choice', true);
  assert.equal(await view(), 'manual');
  assert(await step.getByRole('heading').evaluate(e => e === document.activeElement), 'Missing destination focus');
  for (const name of ['Install A New Instance','Use An Existing Instance']) assert(await action(step, name).isVisible());
  await page.goBack(); await page.waitForURL(guide.href); await ready(); assert.equal(await view(), 'start');
  await page.goForward(); await page.waitForURL(guide.href + '#manual'); await ready(); assert.equal(await view(), 'manual');
  await nav(action(step, /^Back\b/i), guide.href + '#start', 'walkthrough Back');
  await move('Agent');
  const blocks = step.locator('pre:has(code)'); assert.equal(await blocks.count(), 1);
  await shot('agent-prompt'); await copy(blocks, true); const prompt = await copy(blocks); verifyPrompt(prompt);
  assert(prompt.includes('https://github.com/Zuriel-Labs/gatekeeper#set-up-gatekeeper-with-an-agent'));
  for (const p of [/existing/i, /new/i, /authorized|authorised/i, /sign.in/i, /consent/i, /secret/i, /automat|without.*(?:prompt|ask)|do not wait/i]) assert.match(prompt,p);
  for (const app of apps) assert(prompt.includes(app));
  await move(/^Back\b/i);
  // Walk real paths, including each side of a join. Never execute the displayed commands.
  for (const branch of ['existing', 'native', 'container', 'existing-none', 'new-none']) {
    const existing = branch.startsWith('existing'), none = branch.endsWith('none');
    const prefix = existing ? 'existing' : 'new';
    const appIDs = apps.map(a => `${prefix}-${a.toLowerCase().replace(' ', '')}`);
    const trail = [prefix, ...(existing ? [] : ['environment','oauth']), `${prefix}-apps`, ...appIDs,
      ...(existing ? [] : ['engine']), ...(branch === 'native' ? ['native','native-auth','serve'] : branch === 'container' ? ['container','container-start','container-auth'] : []),
      ...(existing || !none ? ['key'] : []), ...(!none ? ['connect'] : []), 'verify'];
    await move('Manual'); await move(existing ? 'Use An Existing Instance' : 'Install A New Instance');
    for (const [i,id] of trail.entries()) {
      assert.equal(await view(), id, branch);
      if (id === `${prefix}-apps`) assert((await step.innerText()).includes('If you don’t want to include a Workspace app, skip its step.'));
      const appIndex = appIDs.indexOf(id), app = apps[appIndex];
      if (app) assert.equal(await step.getByRole('heading').innerText(), app);
      if (existing) for (const code of await blocks.allTextContents()) assert.doesNotMatch(code, /git clone|compose up|gatekeeper auth --flow/);
      if (id === 'verify') {
        assert.equal(await blocks.count(), 1); verifyPrompt(await copy(blocks));
        if (branch === 'existing') await shot('manual-verification'); break;
      }
      const skip = app && (none || (branch === 'native' && appIndex % 2 === 1));
      if (!skip && !(none && id === 'key')) for (const block of await blocks.all()) await copy(block);
      if (app === 'Gmail' && branch === 'native') await shot('skip-gmail');
      const next = skip ? `Skip ${app}` : none && ['engine','key'].includes(id) ? 'Continue Without Apps' :
        id === 'engine' ? branch === 'native' ? 'Native Python' : 'Docker Or Podman' : 'Next';
      const dest = trail[i+1];
      if (next === 'Next' && !row.transitions.includes('walkthrough Next')) await nav(action(step,next), guide.href + '#' + dest, 'walkthrough Next');
      else await move(next);
      assert.equal(await view(),dest, `${branch}: ${id} → ${next}`);
      // Check path-aware Back at joins and on each independently skippable app.
      if (app || ['key','verify'].includes(dest)) {
        await move('Back'); assert.equal(await view(),id, `${branch}: Back from ${dest}`);
        await move(next);
      }
    }
    row.paths[branch] = trail;
    await page.goto(guide.href); await ready();
  }
  assert.deepEqual(errors, []);
}

(async () => {
  const browser = await chromium.launch(), rows = [];
  try {
    for (const [width,height,touch,motion] of [[360,800,true,'reduce'],[1440,900,false,'no-preference']]) {
      const page = await browser.newPage({viewport:{width,height}, hasTouch:touch, isMobile:touch, reducedMotion:motion, permissions:['clipboard-read','clipboard-write']});
      const row = {width,touch,motion,paths:{},copies:0,transitions:[]}; rows.push(row);
      try { await check(page,row); } catch(e) { row.error=e.message; process.exitCode=1; }
      finally { await page.close(); }
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(out,'guided-report.json'),JSON.stringify(rows,null,2)+'\n'); console.log(JSON.stringify(rows,null,2));
})().catch(e => { console.error(e); process.exitCode=1; });
