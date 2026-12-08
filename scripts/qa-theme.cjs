// Use the loopback preview and Playwright installation in scripts/preview-pages.md.
// NODE_PATH=<deps>/node_modules node scripts/qa-theme.cjs ORIGIN EVIDENCE
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const [origin, out] = process.argv.slice(2);
const base = new URL('/gatekeeper/', origin);
assert(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname));
fs.mkdirSync(out, { recursive: true });

async function check(page, slug, width, motion) {
  assert.equal((await page.goto(new URL(slug === 'home' ? './' : 'SETUP.html', base).href)).status(), 200);
  const prefix = `${slug}-${width}-${motion}`;
  const capture = state => page.screenshot({ path: path.join(out, `${prefix}-${state}.png`) });
  await capture('initial');
  const button = page.getByRole('banner').getByRole('button');
  assert.equal(await button.count(), 1, 'Expected one theme button in header');
  const box = await button.boundingBox();
  const header = page.getByRole('banner');
  const brand = await header.locator('.brand').boundingBox();
  assert(box && box.x > width / 2 && box.x + box.width <= width && box.y >= 0 && box.y < brand.y + brand.height, 'Expected top-right header control');
  for (const link of await header.getByRole('link').all()) {
    const r = await link.evaluate(a => { const range = document.createRange(); range.selectNodeContents(a); return range.getBoundingClientRect().toJSON(); });
    if (r && r.y < box.y + box.height && r.y + r.height > box.y) assert(r.x + r.width <= box.x + 1, 'Header link overlaps or sits right of theme control');
  }
  for (let i = 0; i < 16 && !(await button.evaluate(b => b === document.activeElement)); i++) await page.keyboard.press('Tab');
  assert(await button.evaluate(b => b === document.activeElement && b.matches(':focus-visible') && getComputedStyle(b).outlineStyle !== 'none'), 'Missing keyboard focus');
  const state = () => button.evaluate(b => ({
    background: getComputedStyle(document.body).backgroundColor,
    ink: getComputedStyle(document.body).color,
    rays: Number(getComputedStyle(b.querySelector('.rays')).opacity),
    cutout: getComputedStyle(b.querySelector('.cutout')).transform,
  }));
  const dark = await state();
  assert.equal(dark.rays, 0, 'Moon should have no sun rays');
  assert.equal(await page.getByRole('button', {name:/light mode/i, pressed:false}).count(), 1, 'First visit must announce dark state');
  for (const [key, light] of [['Enter', true], ['Space', false]]) {
    // Sample the actual icon through the native keyboard click, including its first paint.
    await button.evaluate(b => { window.themeFrames = []; b.addEventListener('click', () => {
      const frame = () => { window.themeFrames.push(Number(getComputedStyle(b.querySelector('.rays')).opacity));
        const active = b.getAnimations({subtree:true}).length;
        window.themeAnimated ||= active > 0;
        if (active || window.themeFrames.length < 3) requestAnimationFrame(frame); else window.themeFramesDone = true; };
      window.themeFramesDone = false; window.themeAnimated = false; requestAnimationFrame(frame);
    }, {once:true}); });
    await page.keyboard.press(key);
    await page.waitForFunction(() => window.themeFramesDone, null, {timeout:3000});
    const frames = await page.evaluate(() => window.themeFrames);
    const mode = await state();
    const name = light ? 'light' : 'dark';
    assert.equal(await button.getAttribute('aria-pressed'), String(light));
    assert(await page.getByRole('button', {name:/light mode/i, pressed:light}).count(), 'Light-mode switch must expose current pressed state');
    assert.equal(mode.rays, Number(light));
    if (motion === 'reduce') assert(!await page.evaluate(() => window.themeAnimated) && frames.every(v => v === Number(light)), 'Reduced motion must switch immediately');
    else assert(frames.some(v => v > 0 && v < 1), 'Expected intermediate rendered icon frames');
    if (light) {
      assert.notEqual(mode.cutout, dark.cutout, 'Moon cutout must move away for sun');
      const rgb = color => Number(color.match(/\d+/)[0]);
      assert(rgb(dark.background) < rgb(dark.ink) && rgb(mode.background) > rgb(mode.ink), 'Expected dark then light surface and ink');
    } else assert.deepEqual(mode, dark);
    await capture(name);
  }
  return box;
}

(async () => {
  const browser = await chromium.launch();
  const results = [];
  try {
    for (const [width,height] of [[360,800], [1440,900]]) for (const motion of ['no-preference','reduce']) {
      let home;
      for (const slug of ['home','guide']) {
        const page = await browser.newPage({viewport:{width,height}, colorScheme:'light', reducedMotion:motion});
        const row = {slug,width,motion}; results.push(row);
        try {
          row.box = await check(page,slug,width,motion);
          if (slug === 'home') home = row.box; else assert.deepEqual(row.box, home, 'Header position changed between pages');
        } catch (e) { row.error = e.message; process.exitCode = 1; }
        finally { await page.close(); }
      }
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(out,'theme-report.json'), JSON.stringify(results,null,2)+'\n');
  console.table(results.map(({slug,width,motion,error}) => ({slug,width,motion,result:error || 'pass'})));
})().catch(e => {console.error(e); process.exitCode = 1;});
