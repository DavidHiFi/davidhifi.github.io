(() => {
  const nav = document.querySelector('[data-nav]');
  const toggle = nav.querySelector('.nav__toggle');
  const links = document.getElementById('nav-links');

  const onScroll = () => nav.classList.toggle('is-stuck', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const setOpen = (open) => {
    if (!open && toggle.getAttribute('aria-expanded') === 'false') return;
    links.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) links.querySelector('a').focus({ preventScroll: true });
  };
  nav.classList.add('is-ready');
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  links.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target) || event.target.closest('.logo')) setOpen(false);
  });
  nav.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) setOpen(false);
  });
  matchMedia('(max-width: 960px)').addEventListener('change', () => setOpen(false));

  const viewer = document.querySelector('.viewer');
  if (viewer?.showModal) {
    const image = new Image();
    viewer.append(image);
    document.querySelectorAll('.preview').forEach((link) => {
      link.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const title = link.closest('.card, .feature').querySelector('h2, h3');
        viewer.querySelector('h2').textContent = title.textContent;
        image.alt = link.querySelector('img').alt;
        image.src = link.href;
        image.width = Number(link.querySelector('img').getAttribute('width'));
        viewer.showModal();
      });
    });
    viewer.addEventListener('click', (event) => {
      if (event.target === viewer) viewer.close();
    });
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    const source = document.getElementById(btn.dataset.copy);
    const status = document.getElementById('copy-status');
    let resetTimer;
    btn.hidden = false;

    btn.addEventListener('click', async () => {
      const text = source.textContent.trim();
      let done = true;
      try { await navigator.clipboard.writeText(text); } catch {
        const selection = getSelection();
        const range = document.createRange();
        range.selectNodeContents(source);
        selection.removeAllRanges();
        selection.addRange(range);
        try { done = document.execCommand('copy'); } catch { done = false; }
        if (done) selection.removeAllRanges();
      }
      clearTimeout(resetTimer);
      btn.textContent = done ? 'Copied' : 'Copy manually';
      status.textContent = done ? 'Theme link copied.' : 'Select and copy the theme link manually.';
      btn.classList.toggle('is-done', done);
      resetTimer = setTimeout(() => {
        btn.textContent = 'Copy';
        btn.classList.remove('is-done');
      }, 1800);
    });
  });

  // Keep one small cache per tab. Recheck when a long-running tab comes back.
  const dates = document.querySelectorAll('[data-repo]');
  if (!dates.length) return;
  const hour = 3600000;
  const key = 'portfolio-pushes-v2';
  const format = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  let cache;
  try { cache = JSON.parse(sessionStorage.getItem(key)); } catch {}

  function showDates() {
    for (const line of dates) {
      const value = cache?.pushed?.[line.dataset.repo.toLowerCase()];
      if (!Number.isFinite(Date.parse(value))) {
        line.hidden = true;
        line.replaceChildren();
        continue;
      }
      const time = document.createElement('time');
      time.dateTime = value;
      time.textContent = format.format(new Date(value));
      line.replaceChildren('Updated ', time);
      line.hidden = false;
    }
  }

  let timer;
  async function refresh() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = Date.now();
    const age = now - cache?.at;
    if (age >= 0 && age < hour) {
      timer = setTimeout(refresh, hour - age);
      return;
    }
    timer = setTimeout(refresh, hour);
    try {
      const response = await fetch('https://api.github.com/users/DavidHiFi/repos?per_page=100&sort=pushed');
      if (!response.ok) return;
      const list = await response.json();
      const pushed = Object.fromEntries(list.filter((repo) => !repo.archived)
        .map((repo) => [repo.name.toLowerCase(), repo.pushed_at]));
      cache = { at: now, pushed };
      showDates();
      sessionStorage.setItem(key, JSON.stringify(cache));
    } catch { /* Keep the last known dates if GitHub or storage is unavailable. */ }
  }
  showDates();
  refresh();
  document.addEventListener('visibilitychange', refresh);
})();
