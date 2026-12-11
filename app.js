// «Оживляет» страницы сайта ЦК КП НРТК. Редактировать этот файл не нужно:
// весь контент (новости, статус, события, изменения) лежит прямо в HTML-файлах.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover)').matches;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------- Даты ----------
  function parseDate(d) {
    const t = new Date(String(d || '').trim().replace(' ', 'T'));
    return isNaN(t) ? null : t;
  }
  function fmtDate(d) {
    const t = parseDate(d);
    if (!t) return '';
    const opts = { day: 'numeric', month: 'long', year: 'numeric' };
    if (/[ T]\d{1,2}:\d{2}/.test(String(d))) { opts.hour = '2-digit'; opts.minute = '2-digit'; }
    return t.toLocaleString('ru-RU', opts);
  }
  function plural(n, a, b, c) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return a;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return b;
    return c;
  }
  // Сколько календарных дней от сегодня (отрицательное — прошлое)
  function dayDiff(t) {
    const a = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const n = new Date();
    const b = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    return Math.round((a - b) / 864e5);
  }
  function relText(d) {
    const t = parseDate(d);
    if (!t) return '';
    const k = dayDiff(t);
    if (k === 0) return 'сегодня';
    if (k === 1) return 'завтра';
    if (k === -1) return 'вчера';
    if (k > 1 && k <= 60) return 'через ' + k + ' ' + plural(k, 'день', 'дня', 'дней');
    if (k < -1 && k >= -60) return -k + ' ' + plural(-k, 'день', 'дня', 'дней') + ' назад';
    return '';
  }
  function tagClass(tag) {
    const t = String(tag || '').toLowerCase();
    if (t.startsWith('добав')) return 'add';
    if (t.startsWith('измен')) return 'chg';
    if (t.startsWith('исправ')) return 'fix';
    if (t.startsWith('удал')) return 'rem';
    return '';
  }

  // ---------- Фон: свечение, частицы, подсветка под курсором ----------
  function buildBackground() {
    const bg = el('div', 'bg');
    ['b1', 'b2', 'b3'].forEach((c) => bg.appendChild(el('div', 'blob ' + c)));
    const canvas = el('canvas');
    canvas.id = 'particles';
    bg.appendChild(canvas);
    const glow = el('div', 'cursor-glow');
    bg.appendChild(glow);
    document.body.prepend(bg);

    const mouse = { x: -9999, y: -9999 };
    window.addEventListener('pointermove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (canHover) {
        glow.style.setProperty('--gx', e.clientX + 'px');
        glow.style.setProperty('--gy', e.clientY + 'px');
      }
    }, { passive: true });

    if (reduce) { canvas.remove(); return; }

    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, ps = [];
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, (w * h) / 20000));
      ps = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.4 + 0.5,
      }));
    }
    resize();
    window.addEventListener('resize', resize);

    const LINK = 125;
    (function frame() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(190,185,255,0.6)';
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        for (let j = i + 1; j < ps.length; j++) {
          const q = ps[j];
          const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy);
          if (d < LINK) {
            ctx.strokeStyle = 'rgba(150,140,255,' + ((1 - d / LINK) * 0.2).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
        const mx = p.x - mouse.x, my = p.y - mouse.y, md = Math.hypot(mx, my);
        if (md < 150) {
          ctx.strokeStyle = 'rgba(56,208,255,' + ((1 - md / 150) * 0.5).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
      requestAnimationFrame(frame);
    })();
  }

  // Блик на карточке следует за курсором
  function cardSpotlight() {
    if (!canHover) return;
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest && e.target.closest('.card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', e.clientX - r.left + 'px');
      card.style.setProperty('--my', e.clientY - r.top + 'px');
    }, { passive: true });
  }

  // ---------- Печатающийся текст ----------
  function typed(node) {
    const words = (node.dataset.words || '').split('|').map((s) => s.trim()).filter(Boolean);
    if (!words.length) return;
    if (reduce) { node.textContent = words[0]; return; }
    let wi = 0, ci = 0, del = false;
    (function tick() {
      const w = words[wi];
      node.textContent = w.slice(0, ci);
      if (!del) {
        if (ci >= w.length) { del = true; return setTimeout(tick, 1700); }
        ci++;
        setTimeout(tick, 80);
      } else {
        if (ci <= 0) { del = false; wi = (wi + 1) % words.length; return setTimeout(tick, 350); }
        ci--;
        setTimeout(tick, 40);
      }
    })();
  }

  // ---------- Карточки: метки, даты, NEW, сортировка ----------
  function enhanceFeeds() {
    $$('[data-feed]').forEach((feed) => {
      const cards = $$(':scope > article.card', feed);
      const mode = feed.dataset.sort; // "events" — ближайшие сначала

      cards.forEach((card) => {
        const d = card.dataset.date;
        const tag = card.dataset.tag;
        const t = parseDate(d);
        const k = t ? dayDiff(t) : null;
        const pinned = card.hasAttribute('data-pinned');

        if (!card.querySelector('.meta')) {
          const meta = el('div', 'meta');
          if (pinned) meta.appendChild(el('span', 'tag pin', '📌 Закреплено'));
          if (k !== null && k <= 0 && k >= -3 && card.dataset.new !== 'off') meta.appendChild(el('span', 'tag new', 'NEW'));
          if (tag) meta.appendChild(el('span', 'tag ' + tagClass(tag), tag));
          if (d) meta.appendChild(el('span', '', fmtDate(d)));
          const rel = relText(d);
          if (rel) meta.appendChild(el('span', 'rel', '· ' + rel));
          card.prepend(meta);
        }
        const tc = tagClass(tag);
        if (tc) card.classList.add('t-' + tc);
        card.classList.add('reveal');
      });

      // Сортировка: закреплённые → остальные по дате
      const key = (c) => { const t = parseDate(c.dataset.date); return t ? t.getTime() : 0; };
      const now = Date.now();
      cards.sort((a, b) => {
        const pa = a.hasAttribute('data-pinned') ? 1 : 0, pb = b.hasAttribute('data-pinned') ? 1 : 0;
        if (pa !== pb) return pb - pa;
        const ka = key(a), kb = key(b);
        if (mode === 'events') {
          // предстоящие по возрастанию, прошедшие — в конце по убыванию
          const fa = ka >= now - 864e5, fb = kb >= now - 864e5;
          if (fa !== fb) return fa ? -1 : 1;
          return fa ? ka - kb : kb - ka;
        }
        return kb - ka;
      });
      cards.forEach((c) => feed.appendChild(c));

      if (feed.dataset.featured === 'true' && cards.length) cards[0].classList.add('featured');

      if (!cards.length) feed.appendChild(el('div', 'empty', 'Пока здесь пусто.'));
    });
  }

  // ---------- Счётчик с анимацией ----------
  function countTo(node, target) {
    const from = parseInt(node.textContent.replace(/\D/g, ''), 10) || 0;
    if (reduce || from === target) { node.textContent = target.toLocaleString('ru-RU'); return; }
    const t0 = performance.now(), dur = 900;
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      node.textContent = Math.round(from + (target - from) * e).toLocaleString('ru-RU');
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  // ---------- Discord: онлайн и участники в реальном времени ----------
  function discordLive() {
    const link = $('[data-discord]');
    const m = link && (link.getAttribute('href') || '').match(/discord(?:\.gg|(?:app)?\.com\/invite)\/([\w-]+)/i);
    if (!m) return;
    const badge = $('[data-discord-badge]');
    const stats = $('[data-discord-stats]');
    if (!badge && !stats) return;

    async function load() {
      try {
        const r = await fetch('https://discord.com/api/v10/invites/' + m[1] + '?with_counts=true');
        if (!r.ok) throw new Error('bad');
        const j = await r.json();
        const online = j.approximate_presence_count;
        const members = j.approximate_member_count;
        if (typeof online !== 'number') throw new Error('no data');
        $$('[data-discord-online]').forEach((n) => countTo(n, online));
        if (typeof members === 'number') $$('[data-discord-members]').forEach((n) => countTo(n, members));
        if (badge) badge.hidden = false;
        if (stats && typeof members === 'number') stats.hidden = false;
      } catch (e) { /* нет сети или Discord не ответил — блок просто не показываем */ }
    }
    load();
    setInterval(load, 60000);
  }

  // ---------- Minecraft: статус ----------
  function minecraft() {
    const box = $('#mc');
    if (!box) return;
    const cfg = {
      online: box.dataset.online === 'true',
      address: (box.dataset.address || '').trim(),
      version: (box.dataset.version || '').trim(),
      note: (box.dataset.note || '').trim(),
      auto: box.dataset.auto === 'true',
    };
    box.classList.add('reveal');
    let players = null;

    function render() {
      box.className = 'status-card reveal in ' + (cfg.online ? 'on' : 'off');
      box.replaceChildren();

      const head = el('div', 'status-head');
      head.appendChild(el('span', 'dot'));
      const ht = el('div');
      ht.appendChild(el('div', 'status-title', cfg.online ? 'Сервер включён' : 'Сервер выключен'));
      ht.appendChild(el('div', 'status-sub', cfg.online ? 'Можно заходить и играть' : 'Ждём, когда его включат'));
      head.appendChild(ht);
      box.appendChild(head);

      const grid = el('div', 'info-grid');

      const a = el('div', 'info');
      a.appendChild(el('div', 'label', 'Адрес'));
      const av = el('div', 'value');
      av.appendChild(el('code', '', cfg.address || 'пока не указан'));
      if (cfg.address) {
        const copy = el('button', 'btn ghost', 'Копировать');
        copy.type = 'button';
        copy.onclick = async () => {
          try {
            await navigator.clipboard.writeText(cfg.address);
          } catch (e) {
            const t = document.createElement('textarea');
            t.value = cfg.address;
            document.body.appendChild(t);
            t.select();
            try { document.execCommand('copy'); } catch (_) {}
            t.remove();
          }
          copy.textContent = 'Скопировано ✓';
          setTimeout(() => (copy.textContent = 'Копировать'), 1600);
        };
        av.appendChild(copy);
      }
      a.appendChild(av);
      grid.appendChild(a);

      const v = el('div', 'info');
      v.appendChild(el('div', 'label', 'Версия'));
      v.appendChild(el('div', 'value', cfg.version || 'пока не указана'));
      grid.appendChild(v);

      if (cfg.online && players) {
        const p = el('div', 'info');
        p.appendChild(el('div', 'label', 'Игроки'));
        p.appendChild(el('div', 'value', players.online + ' / ' + players.max));
        grid.appendChild(p);
      }
      box.appendChild(grid);

      if (cfg.note) box.appendChild(el('p', 'note', cfg.note));
    }
    render();

    if (cfg.auto && cfg.address) {
      async function check() {
        try {
          const r = await fetch('https://api.mcsrvstat.us/3/' + encodeURIComponent(cfg.address));
          if (!r.ok) throw new Error('bad');
          const j = await r.json();
          if (typeof j.online !== 'boolean') throw new Error('no data');
          cfg.online = j.online;
          players = j.online && j.players ? { online: j.players.online, max: j.players.max } : null;
          render();
        } catch (e) { /* оставляем то, что написано в data-online */ }
      }
      check();
      setInterval(check, 60000);
    }
  }

  // ---------- Плавное появление ----------
  function reveal() {
    const items = $$('.reveal');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => entries.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        }),
        { threshold: 0.08 }
      );
      items.forEach((n) => io.observe(n));
    } else {
      items.forEach((n) => n.classList.add('in'));
    }
  }

  // ---------- Запуск ----------
  buildBackground();
  cardSpotlight();
  enhanceFeeds();
  minecraft();
  $$('.typed').forEach(typed);
  $$('[data-year]').forEach((n) => (n.textContent = new Date().getFullYear()));
  discordLive();
  reveal();
})();
