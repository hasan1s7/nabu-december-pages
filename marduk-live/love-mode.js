/* Marduk — Alexandra's little world. No dependencies or external services. */
(() => {
  'use strict';
  const source = document.currentScript;
  const base = new URL('.', source && source.src ? source.src : document.baseURI);
  const asset = name => new URL('assets/' + name, base).href;
  const themes = {
    powerpuff: {
      label: 'Powerpuff love', image: 'powerpuff.webp', alt: 'Our Powerpuff love scene',
      title: 'Sugar, spice & you.', action: 'Send a little love', hint: 'Tap our picture for a heart shower.',
      notes: ['My favorite superpower? Making you smile.', 'You make every ordinary day feel a little extraordinary.', 'Your heart is my favorite place to be.']
    },
    invention: {
      label: 'Phineas & Ferb', image: 'phineas-ferb.jpg', alt: 'Disney artwork featuring Phineas and Ferb with their friends',
      title: 'Today, we build a little joy.', action: 'Start the love machine', hint: 'Tap the invention and see what happens.',
      notes: ['If I could build anything, it would be more afternoons with you.', 'A little invention for a very big feeling.', 'The best adventure is the one that ends with you.']
    },
    bubbles: {
      label: 'SpongeBob', image: 'spongebob.webp', alt: 'SpongeBob SquarePants in official Nickelodeon artwork',
      title: 'A whole ocean of love.', action: 'Blow heart bubbles', hint: 'Tap the picture to send bubbles floating.',
      notes: ['Every little bubble carries a little kiss.', 'Even a whole ocean could not hold how much I adore you.', 'You are my favorite person to be completely silly with.']
    }
  };
  const read = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch (_) { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch (_) { /* Storage can be unavailable. */ } };
  const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S3 14.6 3 8.4C3 3.3 9 2 12 6c3-4 9-2.7 9 2.4C21 14.6 12 20 12 20Z"/></svg>';

  function boot() {
    if (document.getElementById('md-love-dock')) return;
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = new URL('love-mode.css', base).href;
    document.head.append(css);
    const mount = document.getElementById('marduk-love-home');
    const isHome = Boolean(mount);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let enabled = read('marduk-love', 'on') !== 'off';
    let selected = read('marduk-love-theme', 'powerpuff');
    if (!themes[selected]) selected = 'powerpuff';
    let noteIndex = 0;
    let returnFocus = null;
    let playTimer = null;
    const sky = document.createElement('div');
    sky.className = 'md-love-sky';
    sky.setAttribute('aria-hidden', 'true');
    document.body.append(sky);

    const panel = document.createElement('section');
    panel.className = 'md-love-panel';
    panel.id = 'md-love-panel';
    panel.setAttribute('aria-labelledby', 'md-love-heading');
    panel.innerHTML = `
      <div class="md-love-intro">
        <p class="md-love-kicker">A little world for Alexandra</p>
        <h2 id="md-love-heading">For my favorite future nurse <span aria-hidden="true">♡</span></h2>
        <p class="md-love-lede">A little magic, a little ridiculousness. All my love.</p>
      </div>
      <div class="md-love-tabs" role="tablist" aria-label="Choose a cartoon world">
        <button type="button" role="tab" data-md-theme="powerpuff" id="md-theme-powerpuff" aria-controls="md-love-world"><span aria-hidden="true">♡</span> Powerpuff love</button>
        <button type="button" role="tab" data-md-theme="invention" id="md-theme-invention" aria-controls="md-love-world"><span aria-hidden="true">✧</span> Phineas &amp; Ferb</button>
        <button type="button" role="tab" data-md-theme="bubbles" id="md-theme-bubbles" aria-controls="md-love-world"><span aria-hidden="true">◌</span> SpongeBob</button>
      </div>
      <div class="md-love-world" id="md-love-world" role="tabpanel">
        <div class="md-love-frame">
          <button class="md-love-picture" type="button"><img class="md-love-art" width="720" height="520" decoding="async" alt=""><span class="md-love-art-fallback" hidden><span aria-hidden="true">♡</span><strong></strong><small>Picture unavailable</small></span></button>
          <div class="md-love-effects" aria-hidden="true"></div>
          <span class="md-love-stamp" aria-hidden="true">made of love</span>
        </div>
        <div class="md-love-caption">
          <p class="md-love-scene-title"></p>
          <p class="md-love-note" aria-live="polite" aria-atomic="true"></p>
          <button class="md-love-action" type="button"></button>
          <p class="md-love-hint"></p>
          <p class="md-love-signature">Always yours, Hasan <span aria-hidden="true">♡</span></p>
        </div>
      </div>`;
    const dialog = isHome ? null : document.createElement('dialog');
    if (isHome) mount.append(panel);
    else {
      dialog.className = 'md-love-dialog';
      dialog.id = 'md-love-dialog';
      dialog.setAttribute('aria-labelledby', 'md-love-heading');
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'md-love-close';
      close.setAttribute('aria-label', 'Close Alexandra’s little world');
      close.textContent = '×';
      dialog.append(close, panel);
      document.body.append(dialog);
      close.addEventListener('click', closeDialog);
      dialog.addEventListener('cancel', e => { e.preventDefault(); closeDialog(); });
      dialog.addEventListener('click', e => { if (e.target === dialog) closeDialog(); });
      dialog.addEventListener('close', restoreFocus);
    }
    const dock = document.createElement('div');
    dock.id = 'md-love-dock';
    dock.className = 'md-love-dock';
    if (/\/ring-studio\//.test(location.pathname)) dock.classList.add('md-love-dock--studio');
    dock.innerHTML = `${isHome ? '' : `<button type="button" class="md-love-open" aria-haspopup="dialog" aria-controls="md-love-dialog">${heart}<span>For Alexa</span></button>`}<button type="button" class="md-love-study" aria-pressed="false"><span class="md-love-study-dot" aria-hidden="true"></span><span>Study mode</span><span class="md-love-study-state" aria-hidden="true">Off</span></button>`;
    document.body.append(dock);
    const study = dock.querySelector('.md-love-study');
    const opener = dock.querySelector('.md-love-open');
    const art = panel.querySelector('.md-love-art');
    const artFallback = panel.querySelector('.md-love-art-fallback');
    const picture = panel.querySelector('.md-love-picture');
    const action = panel.querySelector('.md-love-action');
    const note = panel.querySelector('.md-love-note');
    const effects = panel.querySelector('.md-love-effects');
    const tabs = [...panel.querySelectorAll('[data-md-theme]')];

    function restoreFocus() {
      if (!enabled) study.focus({preventScroll: true});
      else if (returnFocus && returnFocus.isConnected) returnFocus.focus({preventScroll: true});
      returnFocus = null;
      if (opener) opener.setAttribute('aria-expanded', 'false');
    }
    function closeDialog() {
      if (!dialog || !dialog.open) return;
      clearEffects();
      if (typeof dialog.close === 'function') dialog.close();
      else { dialog.removeAttribute('open'); restoreFocus(); }
    }
    function openDialog() {
      if (!dialog || !enabled) return;
      returnFocus = document.activeElement;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      opener.setAttribute('aria-expanded', 'true');
      dialog.querySelector('.md-love-close').focus({preventScroll: true});
    }
    function clearEffects() {
      effects.replaceChildren();
      panel.classList.remove('md-love-playing');
      if (playTimer) clearTimeout(playTimer);
      playTimer = null;
    }
    function animateScene() {
      if (!enabled) return;
      noteIndex = (noteIndex + 1) % themes[selected].notes.length;
      note.textContent = themes[selected].notes[noteIndex];
      clearEffects();
      if (motion.matches) return;
      panel.classList.add('md-love-playing');
      const count = selected === 'bubbles' ? 16 : 22;
      for (let i = 0; i < count; i++) {
        const p = document.createElement('span');
        p.className = 'md-love-spark md-love-spark--' + selected;
        p.style.setProperty('--x', (13 + (i * 29 % 74)) + '%');
        p.style.setProperty('--drift', ((i % 2 ? 1 : -1) * (28 + i * 7 % 85)) + 'px');
        p.style.setProperty('--delay', (i % 6 * .065) + 's');
        p.style.setProperty('--size', (15 + i * 7 % 19) + 'px');
        p.style.setProperty('--turn', (i % 2 ? 220 : -220) + 'deg');
        p.textContent = selected === 'invention' && i % 3 === 0 ? '✧' : '♥';
        effects.append(p);
      }
      playTimer = setTimeout(clearEffects, 2600);
    }
    function selectTheme(name, celebrate) {
      selected = name;
      noteIndex = 0;
      write('marduk-love-theme', selected);
      clearEffects();
      const theme = themes[selected];
      panel.dataset.theme = selected;
      art.hidden = false;
      artFallback.hidden = true;
      artFallback.querySelector('strong').textContent = theme.label;
      art.src = asset(theme.image);
      art.alt = theme.alt;
      picture.setAttribute('aria-label', theme.action + ' with ' + theme.label);
      panel.querySelector('.md-love-scene-title').textContent = theme.title;
      panel.querySelector('.md-love-hint').textContent = theme.hint;
      panel.querySelector('#md-love-world').setAttribute('aria-labelledby', 'md-theme-' + selected);
      action.textContent = theme.action + '  ♡';
      note.textContent = theme.notes[0];
      tabs.forEach(tab => {
        const active = tab.dataset.mdTheme === selected;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
      });
      if (celebrate) animateScene();
    }
    function renderPetals() {
      sky.replaceChildren();
      if (!enabled || motion.matches || document.hidden) return;
      const count = innerWidth < 600 ? 13 : 22;
      for (let i = 0; i < count; i++) {
        const p = document.createElement('i');
        p.className = 'md-love-petal';
        p.style.left = (3 + i * 37 % 94) + '%';
        p.style.setProperty('--duration', (11 + i % 8) + 's');
        p.style.setProperty('--delay', (-i * 1.11) + 's');
        p.style.setProperty('--drift', (i % 2 ? 90 : -75) + 'px');
        p.style.setProperty('--size', (9 + i % 7) + 'px');
        p.style.setProperty('--petal', ['#f0a1b8', '#f7c2ca', '#e79ab5', '#fff5f0'][i % 4]);
        sky.append(p);
      }
    }
    function renderMode() {
      study.setAttribute('aria-pressed', String(!enabled));
      study.querySelector('.md-love-study-state').textContent = enabled ? 'Off' : 'On';
      study.title = enabled ? 'Turn on study mode to pause petals and hide love notes' : 'Turn off study mode to bring back petals and love notes';
      panel.hidden = !enabled;
      if (mount) mount.hidden = !enabled;
      if (opener) opener.hidden = !enabled;
      if (!enabled) { closeDialog(); clearEffects(); }
      renderPetals();
    }
    study.addEventListener('click', () => { enabled = !enabled; write('marduk-love', enabled ? 'on' : 'off'); renderMode(); });
    if (opener) { opener.setAttribute('aria-expanded', 'false'); opener.addEventListener('click', openDialog); }
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTheme(tab.dataset.mdTheme, true));
      tab.addEventListener('keydown', e => {
        let next = index;
        if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        else return;
        e.preventDefault();
        selectTheme(tabs[next].dataset.mdTheme, false);
        tabs[next].focus();
      });
    });
    action.addEventListener('click', animateScene);
    picture.addEventListener('click', animateScene);
    art.addEventListener('error', () => { art.hidden = true; artFallback.hidden = false; });
    art.addEventListener('load', () => { art.hidden = false; artFallback.hidden = true; });
    document.addEventListener('visibilitychange', () => { clearEffects(); renderPetals(); });
    const motionChanged = () => { clearEffects(); renderPetals(); };
    if (typeof motion.addEventListener === 'function') motion.addEventListener('change', motionChanged);
    else if (typeof motion.addListener === 'function') motion.addListener(motionChanged);
    window.addEventListener('storage', e => {
      if (e.key === 'marduk-love' || e.key === null) { enabled = read('marduk-love', 'on') !== 'off'; renderMode(); }
      if (e.key === 'marduk-love-theme' && themes[e.newValue]) selectTheme(e.newValue, false);
    });
    document.addEventListener('keydown', e => {
      if (!dialog || !dialog.open) return;
      if (e.key === 'Escape') { e.preventDefault(); closeDialog(); }
      if (e.key === 'Tab') {
        const focusable = [...dialog.querySelectorAll('button:not([disabled])')].filter(el => el.tabIndex >= 0 && !el.hidden);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    selectTheme(selected, false);
    renderMode();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, {once: true});
  else boot();
})();
