(() => {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Theme toggle
  const themeBtn = document.getElementById('theme');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (root.dataset.theme || (systemDark.matches ? 'dark' : 'light')) === 'dark';
  const barColors = document.querySelectorAll('meta[name="theme-color"]');

  const paintBrowserBar = () => {
    if (!root.dataset.theme) return;
    barColors.forEach((m) => { m.content = isDark() ? '#05070f' : '#eef3fb'; });
  };
  paintBrowserBar();

  themeBtn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
      paintBrowserBar();
    };
    if (!document.startViewTransition || calm.matches) { apply(); return; }

    const box = themeBtn.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => { /* transition skipped, theme is already applied */ });
  });

  // Small-screen menu
  const menu = document.getElementById('menu');
  const menuBtn = document.getElementById('menu-btn');
  const setMenu = (open) => {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
  };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.bar')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); }
  });

  // Story text lights up word by word while scrolling
  const story = document.getElementById('story');
  if (!calm.matches) {
    const words = story.textContent.trim().split(/\s+/).map((text) => {
      const s = document.createElement('span');
      s.className = 'w';
      s.textContent = text;
      return s;
    });
    story.replaceChildren(...words.flatMap((w) => [w, ' ']));
    let queued = false;
    const light = () => {
      queued = false;
      const box = story.getBoundingClientRect();
      const start = innerHeight * 0.85;
      const end = innerHeight * 0.45;
      const progress = (start - box.top) / (start - end + box.height);
      words.forEach((w, i) => w.classList.toggle('on', i / words.length < progress));
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(light); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    light();
  }

  // Map lines spread out from Singapore on the way down, and pull back in on the way up.
  // The gap between the two limits stops them flickering around a single point.
  if (!calm.matches) {
    const maps = [...document.querySelectorAll('.map')];
    maps.forEach((m) => m.classList.add('wait'));
    let mapQueued = false;
    const drawMaps = () => {
      mapQueued = false;
      maps.forEach((m) => {
        const box = m.getBoundingClientRect();
        const middle = (box.top + box.height / 2) / innerHeight;
        if (middle < 0.68) m.classList.remove('wait');
        else if (middle > 0.74) m.classList.add('wait');
      });
    };
    const queueMaps = () => { if (!mapQueued) { mapQueued = true; requestAnimationFrame(drawMaps); } };
    addEventListener('scroll', queueMaps, { passive: true });
    addEventListener('resize', queueMaps);
    drawMaps();
  }

  // YouTube loads only when asked for. The list is the channel's uploads, newest first.
  const play = document.getElementById('play');
  play.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/videoseries?list=${play.dataset.list}&autoplay=1`;
    frame.title = 'Latest videos from Sorted with Sumit';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allowFullscreen = true;
    document.getElementById('screen').replaceChildren(frame);
    frame.focus();
  });
})();
