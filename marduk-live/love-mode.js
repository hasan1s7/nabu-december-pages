/* Marduk — Alexandra's little world. No dependencies or external services. */
(() => {
  'use strict';
  const source = document.currentScript;
  const sourceURL = new URL(source && source.src ? source.src : document.baseURI);
  const base = new URL('.', sourceURL);
  const asset = name => new URL('assets/' + name, base).href;
  const themes = {
    powerpuff: {
      label: 'Powerpuff Girls', gif: 'powerpuff.gif', image: 'powerpuff.webp',
      gifAlt: 'Blossom, Bubbles and Buttercup flying through pink hearts',
      alt: 'Our Powerpuff love scene', title: 'Sugar, spice & you.',
      action: 'Send a little love', hint: 'Tap the picture for a heart shower.',
      notes: ['My favorite superpower? Making you smile.', 'You make every ordinary day feel a little extraordinary.', 'Your heart is my favorite place to be.']
    },
    invention: {
      label: 'Phineas & Ferb', gif: 'phineas-ferb.gif', image: 'phineas-ferb.jpg',
      gifAlt: 'Phineas and Ferb getting ready for another adventure',
      alt: 'Phineas and Ferb with their friends', title: 'Let’s build a little joy.',
      action: 'Start the love machine', hint: 'Tap the picture for a little invention burst.',
      notes: ['If I could build anything, it would be more afternoons with you.', 'A little invention for a very big feeling.', 'The best adventure is the one that ends with you.']
    },
    bubbles: {
      label: 'SpongeBob & Patrick', gif: 'spongebob.gif', image: 'spongebob.webp',
      gifAlt: 'SpongeBob and Patrick sharing a hug',
      alt: 'SpongeBob SquarePants', title: 'A whole ocean of love.',
      action: 'Blow heart bubbles', hint: 'Tap the picture to send bubbles floating.',
      notes: ['You are my favorite person to be completely silly with.', 'Every little bubble carries a little kiss.', 'Even a whole ocean could not hold how much I adore you.']
    }
  };
  const read = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch (_) { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch (_) { /* Storage can be unavailable. */ } };
  const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S3 14.6 3 8.4C3 3.3 9 2 12 6c3-4 9-2.7 9 2.4C21 14.6 12 20 12 20Z"/></svg>';

  function boot() {
    if (document.getElementById('md-love-dock')) return;
    const css = document.createElement('link');
    const cssURL = new URL('love-mode.css', base);
    cssURL.search = sourceURL.search || '?v=20261203-gifs-1';
    css.rel = 'stylesheet';
    css.href = cssURL.href;
    document.head.append(css);
    const mount = document.getElementById('marduk-love-home');
    const isHome = Boolean(mount);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let enabled = read('marduk-love', 'on') !== 'off';
    let gifsWanted = read('marduk-love-gifs', 'on') !== 'off';
    let returnFocus = null;
    const cards = [];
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
        <p class="md-love-lede">Three favorite cartoons. A thousand little ways to say I love you.</p>
      </div>
      <div class="md-love-motion-controls">
        <button class="md-love-gif-toggle" type="button" aria-describedby="md-love-motion-status">Pause GIFs</button>
        <p id="md-love-motion-status" class="md-love-motion-status" aria-live="polite"></p>
      </div>
      <div class="md-love-cards"></div>
      <p class="md-love-signature">Always yours, Hasan <span aria-hidden="true">♡</span></p>`;
    const cardGrid = panel.querySelector('.md-love-cards');
    for (const [name, theme] of Object.entries(themes)) {
      const el = document.createElement('article');
      el.className = 'md-love-card';
      el.dataset.theme = name;
      el.setAttribute('aria-labelledby', 'md-love-card-' + name);
      el.innerHTML = `
        <h3 class="md-love-character"></h3>
        <div class="md-love-frame">
          <button class="md-love-picture" type="button"><img class="md-love-art" width="720" height="520" decoding="async" alt=""><span class="md-love-art-fallback" hidden><span aria-hidden="true">♡</span><strong></strong><small>Picture unavailable</small></span></button>
          <div class="md-love-effects" aria-hidden="true"></div>
        </div>
        <div class="md-love-caption">
          <p class="md-love-scene-title"></p>
          <p class="md-love-note" aria-live="polite" aria-atomic="true"></p>
          <button class="md-love-action" type="button"></button>
          <p class="md-love-hint"></p>
        </div>`;
      const card = {
        name, theme, el, index: 0, timer: null, gifFailed: false, stillFailed: false,
        art: el.querySelector('.md-love-art'), fallback: el.querySelector('.md-love-art-fallback'),
        picture: el.querySelector('.md-love-picture'), action: el.querySelector('.md-love-action'),
        note: el.querySelector('.md-love-note'), effects: el.querySelector('.md-love-effects')
      };
      const heading = el.querySelector('.md-love-character');
      heading.id = 'md-love-card-' + name;
      heading.textContent = theme.label;
      card.fallback.querySelector('strong').textContent = theme.label;
      card.picture.setAttribute('aria-label', theme.action + ' with ' + theme.label);
      el.querySelector('.md-love-scene-title').textContent = theme.title;
      el.querySelector('.md-love-hint').textContent = theme.hint;
      card.note.textContent = theme.notes[0];
      card.action.textContent = theme.action;
      card.action.addEventListener('click', () => animateScene(card));
      card.picture.addEventListener('click', () => animateScene(card));
      card.art.addEventListener('load', () => {
        if (!card.art.getAttribute('src')) return;
        card.art.hidden = false;
        card.fallback.hidden = true;
      });
      card.art.addEventListener('error', () => {
        if (card.art.src === asset(theme.gif)) {
          card.gifFailed = true;
          updateMedia();
        } else {
          card.stillFailed = true;
          card.art.hidden = true;
          card.fallback.hidden = false;
        }
      });
      cards.push(card);
      cardGrid.append(el);
    }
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
      dialog.addEventListener('close', () => { clearEffects(); updateMedia(); restoreFocus(); });
    }
    const dock = document.createElement('div');
    dock.id = 'md-love-dock';
    dock.className = 'md-love-dock';
    if (/\/ring-studio\//.test(location.pathname)) dock.classList.add('md-love-dock--studio');
    dock.innerHTML = `${isHome ? '' : `<button type="button" class="md-love-open" aria-haspopup="dialog" aria-controls="md-love-dialog">${heart}<span>For Alexa</span></button>`}<button type="button" class="md-love-study" aria-pressed="false"><span class="md-love-study-dot" aria-hidden="true"></span><span>Study mode</span><span class="md-love-study-state" aria-hidden="true">Off</span></button>`;
    document.body.append(dock);
    const study = dock.querySelector('.md-love-study');
    const opener = dock.querySelector('.md-love-open');
    const gifToggle = panel.querySelector('.md-love-gif-toggle');
    const motionStatus = panel.querySelector('.md-love-motion-status');

    function restoreFocus() {
      if (!enabled) study.focus({preventScroll: true});
      else if (returnFocus && returnFocus.isConnected) returnFocus.focus({preventScroll: true});
      returnFocus = null;
      if (opener) opener.setAttribute('aria-expanded', 'false');
    }
    function closeDialog() {
      if (!dialog || !dialog.open) return;
      if (opener) opener.setAttribute('aria-expanded', 'false');
      clearEffects();
      if (typeof dialog.close === 'function') dialog.close();
      else { dialog.removeAttribute('open'); restoreFocus(); }
      updateMedia();
    }
    function openDialog() {
      if (!dialog || !enabled || dialog.open) return;
      returnFocus = document.activeElement;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      opener.setAttribute('aria-expanded', 'true');
      updateMedia();
      dialog.querySelector('.md-love-close').focus({preventScroll: true});
    }
    function clearCardEffects(card) {
      card.effects.replaceChildren();
      card.el.classList.remove('md-love-playing');
      if (card.timer) clearTimeout(card.timer);
      card.timer = null;
    }
    function clearEffects() { cards.forEach(clearCardEffects); }
    function animateScene(card) {
      if (!enabled) return;
      card.index = (card.index + 1) % card.theme.notes.length;
      card.note.textContent = card.theme.notes[card.index];
      clearCardEffects(card);
      if (motion.matches || document.hidden) return;
      card.el.classList.add('md-love-playing');
      const count = card.name === 'bubbles' ? 16 : 22;
      for (let i = 0; i < count; i++) {
        const p = document.createElement('span');
        p.className = 'md-love-spark md-love-spark--' + card.name;
        p.style.setProperty('--x', (13 + (i * 29 % 74)) + '%');
        p.style.setProperty('--drift', ((i % 2 ? 1 : -1) * (28 + i * 7 % 85)) + 'px');
        p.style.setProperty('--delay', (i % 6 * .065) + 's');
        p.style.setProperty('--size', (15 + i * 7 % 19) + 'px');
        p.style.setProperty('--turn', (i % 2 ? 220 : -220) + 'deg');
        p.textContent = card.name === 'invention' && i % 3 === 0 ? '✧' : '♥';
        card.effects.append(p);
      }
      card.timer = setTimeout(() => clearCardEffects(card), 2600);
    }
    function updateMedia() {
      // Swapping to stills stops GIF animation even in a closed dialog.
      const animate = enabled && gifsWanted && !motion.matches && !document.hidden && (isHome || dialog.open);
      for (const card of cards) {
        const useGif = animate && !card.gifFailed;
        const url = asset(useGif ? card.theme.gif : card.theme.image);
        card.art.alt = useGif ? card.theme.gifAlt : card.theme.alt;
        if (!useGif && card.stillFailed) {
          card.art.removeAttribute('src');
          card.art.hidden = true;
          card.fallback.hidden = false;
          continue;
        }
        if (card.art.getAttribute('src') !== url) {
          card.art.hidden = false;
          card.fallback.hidden = true;
          card.art.src = url;
        }
      }
      gifToggle.textContent = animate ? 'Pause GIFs' : 'Play GIFs';
      gifToggle.disabled = motion.matches;
      gifToggle.title = motion.matches ? 'Still pictures follow your reduced-motion setting' : '';
      if (motion.matches) motionStatus.textContent = 'Still pictures · reduced motion is on';
      else if (!gifsWanted) motionStatus.textContent = 'Still pictures · GIFs paused';
      else if (cards.some(card => card.gifFailed)) motionStatus.textContent = 'Some GIFs are unavailable · still pictures shown';
      else motionStatus.textContent = animate ? 'A little cartoon company, just for you.' : 'GIFs pause while this little world is closed.';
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
      updateMedia();
      renderPetals();
    }
    study.addEventListener('click', () => { enabled = !enabled; write('marduk-love', enabled ? 'on' : 'off'); renderMode(); });
    gifToggle.addEventListener('click', () => {
      if (motion.matches) return;
      gifsWanted = !gifsWanted;
      write('marduk-love-gifs', gifsWanted ? 'on' : 'off');
      updateMedia();
    });
    if (opener) { opener.setAttribute('aria-expanded', 'false'); opener.addEventListener('click', openDialog); }
    document.addEventListener('visibilitychange', () => { clearEffects(); updateMedia(); renderPetals(); });
    const motionChanged = () => { clearEffects(); updateMedia(); renderPetals(); };
    if (typeof motion.addEventListener === 'function') motion.addEventListener('change', motionChanged);
    else if (typeof motion.addListener === 'function') motion.addListener(motionChanged);
    window.addEventListener('storage', e => {
      if (e.key === 'marduk-love' || e.key === 'marduk-love-gifs' || e.key === null) {
        enabled = read('marduk-love', 'on') !== 'off';
        gifsWanted = read('marduk-love-gifs', 'on') !== 'off';
        renderMode();
      }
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
    renderMode();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, {once: true});
  else boot();
})();
