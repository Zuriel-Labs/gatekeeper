// Keep real links: new tabs, bookmarks and browser history still work.
(() => {
  const site = document.currentScript.dataset.site;
  const steps = [...document.querySelectorAll('[data-step]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const main = document.querySelector('main');
  let leaving = false;
  let animation;
  const fade = (from, to) => {
    animation?.cancel();
    if (reduced.matches || !main.animate) return Promise.resolve();
    animation = main.animate([{opacity: from}, {opacity: to}], {duration: 500, easing: 'ease-in-out', fill: 'forwards'});
    return animation.finished.catch(() => {});
  };
  function showStep(focus) {
    if (!steps.length) return;
    const current = steps.find(s => s.dataset.step === location.hash.slice(1)) || steps[0];
    for (const step of steps) step.hidden = step !== current;
    const back = current.querySelector('[data-back]');
    if (back) {
      back.dataset.fallback ||= back.hash;
      back.hash = history.state?.setupPrevious?.[current.id] || back.dataset.fallback;
    }
    if (focus) {
      const title = current.querySelector('h1,h2,h3') || current;
      title.tabIndex = -1;
      title.focus();
    }
  }
  showStep(Boolean(location.hash));
  window.addEventListener('hashchange', () => { showStep(true); leaving = false; fade(0, 1); });
  window.addEventListener('pageshow', event => { if (event.persisted) { leaving = false; animation?.cancel(); showStep(false); } });
  if (document.referrer && new URL(document.referrer).origin === location.origin) fade(0, 1);
  document.addEventListener('click', async event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const dest = new URL(link.href);
    if (dest.origin !== location.origin || !dest.pathname.startsWith(site) || dest.href === location.href) return;
    event.preventDefault();
    if (leaving) return;
    leaving = true;
    await fade(1, 0);
    const current = link.closest('[data-step]');
    const next = steps.find(step => step.id === dest.hash.slice(1));
    if (link.classList.contains('skip')) {
      main.focus();
      main.scrollIntoView();
    } else if (current && next && dest.pathname === location.pathname && dest.search === location.search) {
      // At a branch join, keep Back on this route, including after reload.
      const previous = {...history.state?.setupPrevious};
      if (!link.relList.contains('prev')) previous[next.id] = current.id;
      history.pushState({setupPrevious: previous}, '', dest.href);
      showStep(true);
    } else {
      location.assign(dest.href);
      return;
    }
    leaving = false;
    fade(0, 1);
  });

  for (const block of document.querySelectorAll('pre')) {
    const code = block.querySelector('code') || block;
    const frame = document.createElement('div');
    frame.className = 'copy-block';
    block.before(frame);
    frame.append(block);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy';
    button.title = 'Copy';
    button.setAttribute('aria-label', 'Copy');
    button.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><g><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 6V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h2"/></g><path class="check" d="m4 12 5 5L20 6"/></svg>';
    const status = document.createElement('span');
    status.className = 'copy-status';
    status.setAttribute('role', 'status');
    frame.append(button, status);
    let timer;
    button.onclick = async () => {
      clearTimeout(timer);
      button.classList.remove('copied');
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.classList.add('copied');
        status.textContent = 'Copied';
      } catch {
        button.classList.remove('copied');
        const range = document.createRange(); range.selectNodeContents(code);
        getSelection().removeAllRanges(); getSelection().addRange(range);
        status.textContent = 'Text selected. Use your device’s copy command.';
      }
      timer = setTimeout(() => { button.classList.remove('copied'); status.textContent = ''; }, 3000);
    };
  }
})();
