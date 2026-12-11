// Productpagina Webcraft CMS: alle beweging en interactie.
// Wordt in <head> geladen zodat de klasse "motion" er is vóór de eerste weergave (anders knippert
// de pagina). Met "beweging verminderen" aan blijft alles stil; de vergelijk-schakelaar werkt dan wel.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;
  if (!reduce) root.classList.add('motion');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  function init() {
    header();
    compare();
    today();
    if (reduce) return;
    reveal();
    dots();
    swapWords();
    story();
    ticker();
    if (fine) { cursorRing(); magnets(); spotlights(); heroGlow(); }
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // Voert fn uit bij elke beeldverversing zolang el in beeld is (scheelt rekenwerk).
  function whileVisible(el, fn) {
    let raf = 0, on = false;
    const loop = (t) => { fn(t); raf = requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; raf = requestAnimationFrame(loop); }
      if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
    }).observe(el);
  }

  // Bovenbalk: leesvoortgang.
  function header() {
    const bar = document.querySelector('.progress');
    let ticking = false;
    const update = () => {
      ticking = false;
      const max = root.scrollHeight - innerHeight;
      bar.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  // Binnenschuiven; groepen krijgen een kleine vertraging na elkaar. Tellers lopen op.
  function reveal() {
    document.querySelectorAll('.bento, .how-list, .stats').forEach((g) => {
      g.querySelectorAll(':scope > [data-reveal]').forEach((el, i) => el.style.setProperty('--i', i % 4));
    });
    document.querySelectorAll('[data-count]').forEach((el) => { el.textContent = '0'; });
    const show = (el) => {
      el.classList.add('in');
      el.querySelectorAll('[data-count]').forEach(count);
      // Daarna de eigen stijl terug, anders vertraagt de hover-animatie ook.
      if (el.hasAttribute('data-reveal')) setTimeout(() => el.removeAttribute('data-reveal'), 1000 + (Number(el.style.getPropertyValue('--i')) || 0) * 70);
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); show(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    document.querySelectorAll('[data-reveal], h1').forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) setTimeout(() => show(el), 80); else io.observe(el);
    });
  }
  function count(el) {
    const end = Number(el.dataset.count), t0 = performance.now(), dur = 1600;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 4))));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Hero: raster van stippen dat wijkt voor de muis en zacht golft.
  function dots() {
    const c = document.querySelector('.hero-canvas');
    const hero = document.querySelector('.hero');
    if (!c || !c.getContext) return;
    const ctx = c.getContext('2d');
    const gap = 30;
    let w = 0, h = 0, pts = [], mx = -1e4, my = -1e4;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = [];
      for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) pts.push({ x, y, ox: x, oy: y, vx: 0, vy: 0 });
    };
    size();
    new ResizeObserver(size).observe(c);
    hero.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    hero.addEventListener('pointerleave', () => { mx = my = -1e4; });
    whileVisible(c, (t) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 19600) { const d = Math.sqrt(d2) || 1, f = (140 - d) / 140; p.vx += (dx / d) * f * 1.8; p.vy += (dy / d) * f * 1.8; }
        const wave = Math.sin(t / 1100 + p.ox / 160 + p.oy / 110) * 3;
        p.vx += (p.ox - p.x) * 0.05; p.vy += (p.oy + wave - p.y) * 0.05;
        p.vx *= 0.82; p.vy *= 0.82; p.x += p.vx; p.y += p.vy;
        const near = d2 < 52900 ? 1 - Math.sqrt(d2) / 230 : 0;
        ctx.fillStyle = near > 0 ? `rgba(122,162,255,${0.2 + near * 0.8})` : 'rgba(247,244,239,0.15)';
        const r = 1.1 + near * 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill();
      }
    });
  }

  // Hero: het blauwe woord wordt geselecteerd, gewist en opnieuw getypt.
  async function swapWords() {
    const el = document.querySelector('.swap');
    if (!el) return;
    const words = el.dataset.words.split('|');
    let i = 0;
    await sleep(2600);
    for (;;) {
      el.classList.add('sel'); await sleep(650);
      el.classList.remove('sel'); el.textContent = '';
      i = (i + 1) % words.length;
      for (const ch of words[i]) { el.textContent += ch; await sleep(75 + Math.random() * 60); }
      await sleep(2400);
    }
  }

  // Verhaal: tijdens het scrollen klikt de cursor op de prijs, typt een nieuwe en zet hem online.
  function story() {
    const sec = document.querySelector('.story');
    if (!sec) return;
    const fig = sec.querySelector('.browser');
    const priceEl = sec.querySelector('[data-story-price]');
    const inputEl = sec.querySelector('[data-story-input]');
    const priceBox = sec.querySelector('.d-hot .d-price');
    const from = priceBox.dataset.from, to = priceBox.dataset.to;
    const cursor = sec.querySelector('.b-cursor');
    const steps = [...sec.querySelectorAll('.story-steps li')];
    const targets = { 1: priceBox, 2: sec.querySelector('.b-input'), 3: sec.querySelector('.b-save') };
    // Plek binnen de browser via offsetLeft/Top: los van de 3D-kanteling.
    const spot = (el) => {
      let x = el.offsetWidth * 0.7, y = el.offsetHeight * 0.6;
      for (let n = el; n && n !== fig; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
      return `translate(${x}px, ${y}px)`;
    };
    let last = 0, lastText = '';
    const update = () => {
      const r = sec.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - innerHeight), 0, 1);
      sec.style.setProperty('--sp', p.toFixed(4));
      const step = p < 0.3 ? 1 : p < 0.68 ? 2 : 3;
      // Typen hangt aan de scrollpositie: eerst wissen, dan de nieuwe prijs.
      let text = step === 1 ? from : to;
      if (step === 2) {
        const keep = 2, a = from.length - keep, b = to.length - keep;
        const n = Math.floor(clamp((p - 0.36) / 0.24, 0, 1) * (a + b));
        text = n <= a ? from.slice(0, from.length - n) : to.slice(0, keep + (n - a));
      }
      if (text !== lastText) { priceEl.textContent = text; inputEl.textContent = text; lastText = text; }
      if (step !== last) {
        sec.dataset.step = String(step);
        steps.forEach((li, i) => { li.classList.toggle('on', i + 1 === step); li.classList.toggle('done', i + 1 < step); });
        cursor.style.transform = spot(targets[step]);
        last = step;
      }
    };
    addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    addEventListener('resize', () => { last = 0; update(); });
    update();
  }

  // Ticker: twee rijen die tegen elkaar in lopen; scrollsnelheid geeft extra vaart en een scheve hoek.
  function ticker() {
    const sec = document.querySelector('.ticker');
    if (!sec) return;
    const rows = [...sec.querySelectorAll('.tick-row')].map((row) => ({
      track: row.querySelector('.tick-track'), set: row.querySelector('.tick-set'), dir: Number(row.dataset.dir), x: 0,
    }));
    let lastY = scrollY, v = 0;
    whileVisible(sec, () => {
      v = v * 0.9 + (scrollY - lastY) * 0.1; lastY = scrollY;
      const speed = 0.7 + Math.min(Math.abs(v), 40) * 0.35;
      const skew = clamp(-v * 0.4, -12, 12).toFixed(2);
      for (const r of rows) {
        const wSet = r.set.offsetWidth;
        r.x += r.dir * speed;
        if (r.x <= -wSet) r.x += wSet;
        if (r.x > 0) r.x -= wSet;
        r.track.style.setProperty('--x', `${r.x.toFixed(1)}px`);
        r.track.style.setProperty('--skew', `${skew}deg`);
      }
    });
  }

  // Vergelijken met WordPress: schakelaar wisselt de kaart. Springt één keer vanzelf om.
  function compare() {
    const box = document.querySelector('.compare');
    const sw = document.querySelector('.switch');
    if (!box || !sw) return;
    box.querySelectorAll('.cmp').forEach((c) => c.querySelectorAll('li').forEach((li, i) => li.style.setProperty('--i', i)));
    box.classList.add('ready');
    sw.hidden = false;
    const set = (wc) => { sw.setAttribute('aria-checked', String(wc)); box.dataset.side = wc ? 'wc' : 'wp'; };
    let touched = false;
    sw.addEventListener('click', () => { touched = true; set(sw.getAttribute('aria-checked') !== 'true'); });
    set(false);
    if (reduce) { set(true); return; }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setTimeout(() => { if (!touched) set(true); }, 2600);
    }, { threshold: 0.5 });
    io.observe(box);
  }

  // Openingstijden-tegel: de balk van vandaag oplichten.
  function today() {
    const bars = document.querySelectorAll('.v-week span');
    if (bars.length === 7) bars[(new Date().getDay() + 6) % 7].classList.add('today');
  }

  // Alleen met een muis: cirkel die de muis volgt en groter wordt boven knoppen en links.
  function cursorRing() {
    const ring = document.createElement('div');
    ring.className = 'cursor';
    document.body.append(ring);
    let x = -100, y = -100, cx = -100, cy = -100;
    addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY; ring.classList.add('on');
      ring.classList.toggle('big', !!e.target.closest('a, button, .tile'));
    }, { passive: true });
    document.addEventListener('pointerleave', () => ring.classList.remove('on'));
    const loop = () => {
      cx += (x - cx) * 0.2; cy += (y - cy) * 0.2;
      ring.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
      requestAnimationFrame(loop);
    };
    loop();
  }

  // Knoppen trekken een beetje naar de muis toe.
  function magnets() {
    document.querySelectorAll('.magnet').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1)}px, ${((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1)}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  // Tegels: lichtrand en gloed onder de muis.
  function spotlights() {
    document.querySelectorAll('.tile').forEach((tile) => {
      tile.addEventListener('pointermove', (e) => {
        const r = tile.getBoundingClientRect();
        tile.style.setProperty('--mx', `${e.clientX - r.left}px`);
        tile.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  // Hero: de blauwe gloed schuift een beetje mee met de muis.
  function heroGlow() {
    const hero = document.querySelector('.hero');
    const glow = document.querySelector('.hero-glow');
    hero.addEventListener('pointermove', (e) => {
      glow.style.setProperty('--gx', `${((e.clientX / innerWidth - 0.5) * -60).toFixed(1)}px`);
      glow.style.setProperty('--gy', `${((e.clientY / innerHeight - 0.5) * -60).toFixed(1)}px`);
    });
  }
})();
