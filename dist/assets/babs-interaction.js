(() => {
  const hero = document.getElementById('babs-hero-feature');
  const detailArt = document.querySelector('[data-babs-hero-art]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const makeInkPlates = () => {
    const original = hero?.querySelector('img');
    if (!original || hero.querySelector('.babs-press-art')) return;
    const art = document.createElement('span');
    art.className = 'babs-press-art';
    original.before(art);
    art.append(original);
    const plates = document.createElement('span');
    plates.className = 'babs-press-plates';
    plates.setAttribute('aria-hidden','true');
    for (const color of ['cyan','magenta','yellow','black']) {
      const layer = document.createElement('span');
      layer.className = 'babs-press-ink babs-press-' + color;
      plates.append(layer);
    }
    const marks = document.createElement('span');
    marks.className = 'babs-press-marks';
    plates.append(marks);
    art.append(plates);
  };

  if (hero) {
    if (!reducedMotion.matches) makeInkPlates();
    reducedMotion.addEventListener?.('change', e => { if (!e.matches) makeInkPlates(); });
    let touchTimer;
    const clearTouch = () => {
      clearTimeout(touchTimer);
      hero.removeAttribute('data-babs-touch');
    };
    hero.addEventListener('pointerdown', e => {
      if (reducedMotion.matches || !e.isPrimary || !['touch','pen'].includes(e.pointerType)) return;
      clearTimeout(touchTimer);
      hero.setAttribute('data-babs-touch','');
    }, { passive: true });
    window.addEventListener('pointerup', e => {
      if (!hero.hasAttribute('data-babs-touch') || !e.isPrimary || !['touch','pen'].includes(e.pointerType)) return;
      touchTimer = setTimeout(clearTouch, 200);
    }, { passive: true });
    window.addEventListener('pointercancel', clearTouch, { passive: true });
    window.addEventListener('pageshow', () => {
      clearTouch();
      hero.removeAttribute('data-babs-leaving');
    });
  }

  // A matching native shared element on the two pages handles navigation.
  // Skip unrelated routes and the case's Back to selected work link, which
  // lands below the home hero. No click handler or programmatic navigation.
  const babsPath = '/work/big-ass-biscuits/';
  const toURL = value => value ? new URL(value, location.href) : null;
  const isBabs = url => url?.origin === location.origin && url.pathname.replace(/\/?$/, '/') === babsPath;
  const isHomeHero = url => url?.origin === location.origin && /^\/(index\.html)?$/.test(url.pathname) &&
    ['', '#babs-hero-feature'].includes(url.hash);

  if (hero || detailArt) {
    const sharedHost = hero || document.documentElement;
    window.addEventListener('pageshow', () => { sharedHost.removeAttribute('data-babs-no-flight'); });
    window.addEventListener('pageswap', e => {
      if (!e.viewTransition) return;
      if (reducedMotion.matches) { e.viewTransition.skipTransition(); return; }
      const target = toURL(e.activation?.entry?.url);
      if (target && !(hero ? isBabs(target) : isHomeHero(target))) {
        sharedHost.setAttribute('data-babs-no-flight','');
        return;
      }
      if (!hero) return;
      const rect = hero.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= innerHeight || rect.right <= 0 || rect.left >= innerWidth) {
        sharedHost.setAttribute('data-babs-no-flight','');
        return;
      }
      hero.setAttribute('data-babs-leaving','');
    });
  }

  const poses = document.querySelector('[data-babs-poses]');
  const group = poses?.querySelector('[data-babs-pose-controls]');
  const tabs = group ? [...group.querySelectorAll('button[data-babs-pose]')] : [];
  const panels = tabs.map(tab => document.getElementById(tab.dataset.babsPose));
  if (!group || tabs.length !== 3 || panels.some(panel => !panel || !poses.contains(panel))) return;
  let active = -1;
  const select = (index, focus = false) => {
    if (index !== active) {
      tabs.forEach((tab, i) => {
        const selected = i === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[i].hidden = !selected;
        panels[i].classList.toggle('babs-pose-reveal', selected && active !== -1 && !reducedMotion.matches);
      });
      active = index;
    }
    if (focus) tabs[index].focus();
  };
  group.setAttribute('role', 'tablist');
  group.setAttribute('aria-label', 'Babs badge poses');
  tabs.forEach((tab, i) => {
    const panel = panels[i];
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', e => {
      const next = { ArrowLeft: (i + tabs.length - 1) % tabs.length,
        ArrowRight: (i + 1) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(next, true);
    });
  });
  select(1); // Raised is the approved mark used on the cover.
  poses.setAttribute('data-babs-poses-ready','');
  group.hidden = false;
})();
