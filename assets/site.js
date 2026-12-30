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
    if (open) {
      links.scrollTop = 0;
      links.querySelector('a').focus({ preventScroll: true });
    }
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
    const stage = viewer.querySelector('.viewer__stage');
    const zoom = viewer.querySelector('.viewer__zoom');

    function setZoom(enlarge, x = 0.5, y = 0.5) {
      viewer.classList.toggle('is-zoomed', enlarge);
      zoom.textContent = enlarge ? 'Fit' : 'Zoom in';
      stage.scrollLeft = enlarge ? x * stage.scrollWidth - stage.clientWidth / 2 : 0;
      stage.scrollTop = enlarge ? y * stage.scrollHeight - stage.clientHeight / 2 : 0;
    }

    for (const link of document.querySelectorAll('.preview')) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const title = link.closest('.card, .feature').querySelector('h2, h3');
        const thumb = link.querySelector('img');
        const image = new Image(Number(thumb.getAttribute('width')), Number(thumb.getAttribute('height')));
        image.alt = thumb.alt;
        image.addEventListener('error', () => {
          if (!stage.contains(image)) return;
          const message = document.createElement('p');
          message.textContent = 'This picture couldn’t load. Close it and try again.';
          stage.replaceChildren(message);
          zoom.disabled = true;
        });
        viewer.querySelector('h2').textContent = title.textContent;
        viewer.style.setProperty('--picture-width', image.width + 'px');
        image.src = link.href;
        stage.replaceChildren(image);
        zoom.disabled = false;
        setZoom(false);
        viewer.showModal();
      });
    }
    zoom.addEventListener('click', () => setZoom(!viewer.classList.contains('is-zoomed')));
    stage.addEventListener('click', (event) => {
      if (event.target.tagName !== 'IMG') return;
      const bounds = event.target.getBoundingClientRect();
      setZoom(!viewer.classList.contains('is-zoomed'),
        (event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
    });
    viewer.addEventListener('click', (event) => {
      if (event.target === viewer || event.target === stage) viewer.close();
    });
  }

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
