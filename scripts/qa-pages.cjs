// NODE_PATH=<deps>/node_modules node scripts/qa-pages.cjs SITE_DIR ORIGIN EVIDENCE [OLD_HTML_DIR]
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const [site, origin, out, old] = process.argv.slice(2);
const base = new URL('/gatekeeper/', origin);
assert(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname));
fs.mkdirSync(out, { recursive: true });
const html = dir => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && f.name.endsWith('.html')).map(f => path.relative(dir, path.join(f.parentPath, f.name))).sort();
const pages = html(path.join(site, 'gatekeeper'));
const samples = ['index','SETUP','MCP_SETUP_AGENT','MCP_SETUP_HUMAN','API_REFERENCE','ROUTES','AGENT_ERRORS'];
const report = { pages, cases: [], errors: [], localLinks: 0, fragments: 0, legacyAnchors: 0, externalLinks: [] };
const error = msg => report.errors.push(msg);
async function run() {
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage();
    tab.on('pageerror', e => error(String(e)));
    tab.on('requestfailed', r => error(`${r.url()} ${r.failure()?.errorText}`));
    tab.on('response', r => { if (r.status() >= 400) error(`${r.status()} ${r.url()}`); });
    const ids = new Map(), links = new Set();
    if (old) for (const name of html(old)) if (!pages.includes(name)) error(`Lost page ${name}`);
    for (const name of pages) {
      const url = new URL(name, base);
      await tab.goto(url.href);
      const anchors = await tab.locator('[id],a[name]').evaluateAll(es => es.map(e => e.id || e.name));
      ids.set(url.pathname, new Set(anchors));
      if (old && fs.existsSync(path.join(old, name))) {
        const prev = await tab.evaluate(s => [...new DOMParser().parseFromString(s, 'text/html').querySelectorAll('main [id], .markdown-body [id], article [id]')].map(e=>e.id), fs.readFileSync(path.join(old,name),'utf8'));
        for (const id of new Set(prev)) { report.legacyAnchors++; if (!anchors.includes(id)) error(`Lost ${name}#${id}`); }
      }
      for (const href of await tab.locator('a[href],link[rel=stylesheet],img[src],script[src]').evaluateAll(es => es.map(e => e.href || e.src))) {
        const dest = new URL(href);
        if (dest.origin === 'https://zuriel-labs.github.io' && dest.pathname.startsWith('/gatekeeper/')) { dest.host = base.host; dest.protocol = base.protocol; }
        if (dest.origin === base.origin) links.add(dest.href);
        else if (!report.externalLinks.includes(href)) report.externalLinks.push(href);
      }
      const setup = tab.getByRole('navigation', {name:'Documentation',exact:true}).getByRole('link', {name:'Get started',exact:true});
      const checklist = 'https://github.com/Zuriel-Labs/gatekeeper#set-up-gatekeeper-with-an-agent';
      if (await setup.count() !== 1 || await setup.getAttribute('href') !== checklist) error(`Wrong setup nav: ${name}`);
      if (name === 'index.html') {
        const main = tab.getByRole('main');
        if (await main.getByRole('link',{name:'Get started',exact:true}).getAttribute('href') !== checklist) error('Wrong primary action');
        await main.getByRole('link',{name:'Browse reference',exact:true}).click();
        if (await tab.locator(':target').getAttribute('id') !== 'reference') error('Wrong reference action');
      }
    }
    const checked = new Map();
    for (const href of links) {
      const url = new URL(href); report.localLinks++;
      const key = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
      if (!key.startsWith('/gatekeeper/')) error(`Escapes base: ${href}`);
      if (!checked.has(key)) checked.set(key, (await tab.request.get(new URL(key,base).href)).status());
      if (checked.get(key) !== 200) error(`Broken ${href}`);
      if (url.hash) { report.fragments++; if (!ids.get(key)?.has(decodeURIComponent(url.hash.slice(1)))) error(`Missing target: ${href}`); }
    }
    for (const [width,height] of [[360,800],[768,1024],[1440,900]]) {
      await tab.setViewportSize({ width,height });
      for (const name of pages) {
        await tab.goto(new URL(name === 'index.html' ? './' : name, base).href);
        const row = {name, width}; report.cases.push(row);
        const measured = await tab.evaluate(() => {
          const wide = [...document.querySelectorAll('pre, table')].filter(e => e.scrollWidth > document.documentElement.clientWidth || e.scrollWidth > e.clientWidth + 1);
          return { width: document.documentElement.scrollWidth, wide: wide.length, uncontained: wide.filter(e => {
            for (let p=e; p && p!==document.body; p=p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth) { p.scrollLeft=5; const moved=p.scrollLeft>0; p.scrollLeft=0; if(moved) return false; }
            return true;
          }).length };
        });
        Object.assign(row,measured,{viewport:width});
        if (measured.width > width || measured.uncontained) error(`Overflow ${name}@${width} ${JSON.stringify(measured)}`);
        const slug = name.replace(/\.html$/,''); if (!samples.includes(slug)) continue;
        await tab.screenshot({path:path.join(out,`${slug}-${width}.png`)});
        row.focus=[];
        for (let i=0;i<8;i++) {
          await tab.keyboard.press('Tab');
          const state=await tab.evaluate(() => { const e=document.activeElement,s=getComputedStyle(e),r=e.getBoundingClientRect();return {text:e.innerText.trim(), visible:e.matches(':focus-visible') && s.outlineStyle!=='none' && parseFloat(s.outlineWidth)>0 && r.bottom>0 && r.top<innerHeight}; });
          row.focus.push(state.text); if (!state.visible) error(`No visible focus ${name}@${width}: ${state.text}`);
        }
        const order = ['Skip to content', /Gatekeeper/, 'Get started', 'Deploy', 'Connect an agent', 'Reference', 'Troubleshooting', /GitHub/];
        if (!order.every((v,i) => v instanceof RegExp ? v.test(row.focus[i]) : v === row.focus[i])) error(`Unexpected keyboard order: ${name} ${row.focus.join(' → ')}`);
        if (slug==='ROUTES') {const toc=tab.getByRole('navigation',{name:'On this page'}); await tab.locator('details').first().locator('summary').click(); await toc.getByRole('link').first().click(); if (!await tab.locator(':target').count()) error('Route TOC did not navigate');}
        await tab.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
        const issues=await tab.evaluate(async()=>{ const r=await axe.run(document,{runOnly:['color-contrast']});return {failed:r.violations.flatMap(v=>v.nodes.map(n=>n.target)),incomplete:r.incomplete.flatMap(v=>v.nodes.map(n=>n.target))};});
        row.contrast=issues; if (issues.failed.length) error(`Contrast ${name}@${width}: ${JSON.stringify(issues.failed)}`);
      }
    }
    assert(samples.every(n => pages.includes(n+'.html')));
  } finally { await browser.close(); fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n'); }
  console.log(JSON.stringify({pages:pages.length,cases:report.cases.length,links:report.localLinks,fragments:report.fragments,legacyAnchors:report.legacyAnchors,errors:report.errors},null,2));
  if(report.errors.length) process.exitCode=1;
}
run().catch(e=>{console.error(e);process.exitCode=1;});
