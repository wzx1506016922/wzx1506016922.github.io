(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const views = {
    main: $('#view-main'),
    notes: $('#view-notes')
  };
  const wipe = $('#slashWipe');
  const toastEl = $('#toast');
  const toastMsg = $('#toastMsg');
  let toastTimer = null;
  let isTransitioning = false;

  function isBurnish() {
    return document.documentElement.getAttribute('data-theme') === 'burnish';
  }

  /* ---------- 漫画风 Toast ---------- */
  function showToast(msg) {
    if (!toastEl || !toastMsg) return;
    toastMsg.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-show');
    }, 1800);
  }

  /* ---------- 狂炎模式边缘低多边形浮炎引擎 ---------- */
  const bgCanvas = $('#flameBgCanvas');
  const bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
  const embers = [];
  let bgRaf = null;
  const BURNISH_FLAME_COLORS = ['#ff107a', '#9d4edd', '#00f5d4', '#ff6200', '#ffe600'];

  function resizeBgFlame() {
    if (!bgCanvas || !bgCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bgCanvas.width = Math.floor(window.innerWidth * dpr);
    bgCanvas.height = Math.floor(window.innerHeight * dpr);
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeEmber(randomY) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const side = Math.random() < 0.5 ? 'left' : 'right';
    const margin = w > 1100 ? Math.min(260, w * 0.22) : w * 0.35;
    const x = side === 'left' ? Math.random() * margin : w - Math.random() * margin;

    return {
      x: x,
      y: randomY ? Math.random() * h : h + 20 + Math.random() * 80,
      vy: -(0.55 + Math.random() * 1.35),
      vx: (Math.random() - 0.5) * 0.35,
      size: 6 + Math.random() * 14,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.045,
      color: BURNISH_FLAME_COLORS[Math.floor(Math.random() * BURNISH_FLAME_COLORS.length)],
      alpha: 0.16 + Math.random() * 0.28,
      sharp: Math.random() > 0.3
    };
  }

  function initEmbers() {
    embers.length = 0;
    const count = window.innerWidth < 768 ? 14 : 26;
    for (let i = 0; i < count; i++) embers.push(makeEmber(true));
  }

  function tickBgFlame() {
    if (!bgCtx || !isBurnish() || prefersReduced) {
      bgRaf = null;
      if (bgCtx) bgCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      return;
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    bgCtx.clearRect(0, 0, w, h);

    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      e.y += e.vy;
      e.x += e.vx + Math.sin(e.y * 0.015 + i) * 0.25;
      e.rot += e.vrot;

      if (e.y < -30) {
        embers[i] = makeEmber(false);
        continue;
      }

      bgCtx.save();
      bgCtx.translate(e.x, e.y);
      bgCtx.rotate(e.rot);
      bgCtx.globalAlpha = e.alpha;
      bgCtx.fillStyle = e.color;
      bgCtx.beginPath();
      if (e.sharp) {
        bgCtx.moveTo(0, -e.size * 1.45);
        bgCtx.lineTo(e.size * 0.65, e.size * 0.75);
        bgCtx.lineTo(-e.size * 0.65, e.size * 0.75);
      } else {
        bgCtx.moveTo(0, -e.size * 1.2);
        bgCtx.lineTo(e.size * 0.6, 0);
        bgCtx.lineTo(0, e.size * 1.2);
        bgCtx.lineTo(-e.size * 0.6, 0);
      }
      bgCtx.closePath();
      bgCtx.fill();
      bgCtx.restore();
    }
    bgRaf = requestAnimationFrame(tickBgFlame);
  }

  function syncBgFlame() {
    if (!bgCanvas || !bgCtx || prefersReduced) return;
    if (isBurnish()) {
      resizeBgFlame();
      if (!embers.length) initEmbers();
      if (!bgRaf) bgRaf = requestAnimationFrame(tickBgFlame);
    } else {
      if (bgRaf) {
        cancelAnimationFrame(bgRaf);
        bgRaf = null;
      }
      bgCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  /* ---------- 点击低多边形几何火花引擎 ---------- */
  const fxCanvas = $('#fxCanvas');
  const fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
  const sparks = [];
  let fxRunning = false;
  const FREEZE_SPARKS = ['#ff176b', '#00ccff', '#ffd600', '#11131a', '#ffffff'];
  const BURNISH_SPARKS = ['#ff107a', '#00f5d4', '#ffe600', '#9d4edd', '#ff6200', '#ffffff'];

  function resizeFx() {
    if (!fxCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.floor(window.innerWidth * dpr);
    fxCanvas.height = Math.floor(window.innerHeight * dpr);
    if (fxCtx) fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnSparks(x, y, count) {
    if (prefersReduced || !fxCtx) return;
    const palette = isBurnish() ? BURNISH_SPARKS : FREEZE_SPARKS;
    const n = count || (isBurnish() ? 16 : 12);
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.55;
      const spd = (isBurnish() ? 3.2 : 2.6) + Math.random() * 6.8;
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (isBurnish() ? 2.0 : 1.2),
        size: (isBurnish() ? 6 : 5) + Math.random() * 9.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.34,
        shape: Math.random() > 0.3 ? 'tri' : 'dia',
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 1,
        decay: 0.030 + Math.random() * 0.024
      });
    }
    if (!fxRunning) {
      fxRunning = true;
      requestAnimationFrame(tickSparks);
    }
  }

  function tickSparks() {
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.94;
      p.vy = p.vy * 0.94 + (isBurnish() ? 0.05 : 0.12);
      p.rot += p.vrot;
      p.life -= p.decay;
      if (p.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      const s = p.size * p.life;
      fxCtx.save();
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.fillStyle = p.color;
      fxCtx.strokeStyle = '#09050f';
      fxCtx.lineWidth = 1.4;
      fxCtx.beginPath();
      if (p.shape === 'tri') {
        fxCtx.moveTo(0, -s * 1.25);
        fxCtx.lineTo(s * 0.85, s * 0.8);
        fxCtx.lineTo(-s * 0.85, s * 0.8);
      } else {
        fxCtx.moveTo(0, -s * 1.1);
        fxCtx.lineTo(s * 0.65, 0);
        fxCtx.lineTo(0, s * 1.1);
        fxCtx.lineTo(-s * 0.65, 0);
      }
      fxCtx.closePath();
      fxCtx.fill();
      fxCtx.stroke();
      fxCtx.restore();
    }
    if (sparks.length > 0) {
      requestAnimationFrame(tickSparks);
    } else {
      fxRunning = false;
      fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  if (fxCanvas) {
    resizeFx();
    window.addEventListener('resize', () => {
      resizeFx();
      if (isBurnish()) {
        resizeBgFlame();
        initEmbers();
      }
    });
    document.addEventListener('click', (e) => {
      if (e.target.closest('button, a, .hero')) {
        spawnSparks(e.clientX, e.clientY, e.target.closest('button, a') ? 15 : 10);
      }
    });
  }

  /* ---------- 四重斜斩切屏转场 ---------- */
  function runSlashTransition(midCallback, skipAnimation) {
    if (skipAnimation || prefersReduced || !wipe) {
      midCallback();
      return;
    }
    if (isTransitioning) return;
    isTransitioning = true;
    wipe.classList.remove('is-active');
    void wipe.offsetWidth;
    wipe.classList.add('is-active');

    setTimeout(() => { midCallback(); }, 155);
    setTimeout(() => {
      wipe.classList.remove('is-active');
      isTransitioning = false;
    }, 410);
  }

  /* ---------- 视图切换 ---------- */
  function activateView(viewKey, noteKey, skipAnimation) {
    if (!views[viewKey]) return;
    const alreadyInView = views[viewKey].classList.contains('is-active');

    const applySwitch = () => {
      Object.keys(views).forEach(k => {
        views[k].classList.toggle('is-active', k === viewKey);
      });
      $$('.nav-tab[data-switch-view]').forEach(btn => {
        btn.classList.toggle('is-active', btn.dataset.switchView === viewKey);
      });
      if (viewKey === 'notes' && noteKey) {
        selectNote(noteKey);
      }
      const targetHash = viewKey === 'notes'
        ? '#notes/' + (noteKey || getActiveNote())
        : '#main';
      if (window.location.hash !== targetHash) {
        history.replaceState(null, '', targetHash);
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      updateScrollBar();
    };

    runSlashTransition(applySwitch, skipAnimation || alreadyInView);
  }

  function getActiveNote() {
    const active = $('.note-nav-btn.is-active');
    return active ? active.dataset.selectNote : 'calamity';
  }

  function selectNote(noteKey) {
    if (!$('#note-' + noteKey)) noteKey = 'calamity';
    $$('.note-nav-btn').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.selectNote === noteKey);
    });
    $$('.article-sheet').forEach(sheet => {
      sheet.classList.toggle('is-active', sheet.id === 'note-' + noteKey);
    });
    if (views.notes.classList.contains('is-active')) {
      const targetHash = '#notes/' + noteKey;
      if (window.location.hash !== targetHash) {
        history.replaceState(null, '', targetHash);
      }
    }
  }

  $$('[data-switch-view]').forEach(el => {
    el.addEventListener('click', (e) => {
      const targetView = el.dataset.switchView;
      const targetNote = el.dataset.note || null;
      if (el.tagName === 'A') e.preventDefault();
      activateView(targetView, targetNote, false);
    });
  });

  $$('[data-select-note]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectNote(btn.dataset.selectNote);
      const sheet = $('#note-' + btn.dataset.selectNote);
      if (sheet && window.innerWidth <= 960) {
        sheet.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  /* ---------- 冰封亮调 / 狂炎暗调一键切换 ---------- */
  const btnTheme = $('#btnTheme');
  const themeIcon = $('#themeIcon');
  const themeText = $('#themeText');
  const heroWatermark = $('#heroWatermark');
  const heroSubHint = $('#heroSubHint');
  const railModeText = $('#railModeText');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'burnish') {
      if (themeIcon) themeIcon.textContent = '❄️';
      if (themeText) themeText.textContent = '冰封模式';
      if (heroWatermark) heroWatermark.innerHTML = 'MAD<br>BURNISH';
      if (heroSubHint) heroSubHint.textContent = 'BURNISH MODE ACTIVE · [T] 切回冰封态';
      if (railModeText) railModeText.textContent = 'MAD BURNISH // IGNITED';
    } else {
      if (themeIcon) themeIcon.textContent = '🔥';
      if (themeText) themeText.textContent = '狂炎模式';
      if (heroWatermark) heroWatermark.innerHTML = 'GAME<br>DESIGNER';
      if (heroSubHint) heroSubHint.textContent = '湘南工科大学 · 电子电气工学 · [T] 切狂炎态';
      if (railModeText) railModeText.textContent = 'PRESS [T] TO IGNITE';
    }
    syncBgFlame();
    try { localStorage.setItem('wzx_promare_theme', theme); } catch (_) {}
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'freeze';
    const next = cur === 'freeze' ? 'burnish' : 'freeze';
    runSlashTransition(() => {
      applyTheme(next);
      showToast(next === 'burnish' ? 'IGNITION! // 狂炎模式已点亮' : 'FREEZE! // 已切换冰封亮调');
    }, false);
  }

  if (btnTheme) btnTheme.addEventListener('click', toggleTheme);

  /* ---------- 一键复制电话 / 邮箱 ---------- */
  $$('[data-copy]').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.copy;
      const lbl = btn.dataset.label || '内容';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(() => {
          showToast('COPIED // 已复制' + lbl + '：' + val);
        }).catch(() => { showToast(lbl + '：' + val); });
      } else {
        showToast(lbl + '：' + val);
      }
    });
  });

  /* ---------- URL Hash 路由 ---------- */
  function syncFromHash() {
    const hash = window.location.hash || '';
    if (hash.startsWith('#notes')) {
      const parts = hash.split('/');
      activateView('notes', parts[1] || 'calamity', true);
    } else if (['#background', '#creator', '#notes-summary', '#prototypes'].includes(hash)) {
      activateView('main', null, true);
    }
  }
  syncFromHash();
  window.addEventListener('hashchange', syncFromHash);

  /* ---------- 顶部滚动进度条 ---------- */
  const scrollFill = $('#scrollFill');
  function updateScrollBar() {
    if (!scrollFill) return;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
    scrollFill.style.width = pct.toFixed(1) + '%';
  }
  window.addEventListener('scroll', updateScrollBar, { passive: true });
  updateScrollBar();

  /* ---------- 滚动弹跳入场 ---------- */
  const revealNodes = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !prefersReduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealNodes.forEach(n => io.observe(n));
  } else {
    revealNodes.forEach(n => n.classList.add('is-in'));
  }

  /* ---------- 首屏几何碎片视差 ---------- */
  const hero = $('#heroStage');
  const shards = $$('[data-parallax]');
  if (hero && shards.length && !prefersReduced) {
    hero.addEventListener('mousemove', (e) => {
      const rect = hero.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      shards.forEach(s => {
        const depth = parseFloat(s.dataset.parallax) || 12;
        s.style.transform = `translate3d(${(nx * depth).toFixed(1)}px, ${(ny * depth).toFixed(1)}px, 0)`;
      });
    });
    hero.addEventListener('mouseleave', () => {
      shards.forEach(s => { s.style.transform = 'translate3d(0, 0, 0)'; });
    });
  }

  // 初始化主题
  try {
    const saved = localStorage.getItem('wzx_promare_theme');
    applyTheme(saved === 'burnish' ? 'burnish' : 'freeze');
  } catch (_) {
    applyTheme('freeze');
  }

  /* ---------- 快捷键 ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (k === '1') activateView('main', null, false);
    else if (k === '2') activateView('notes', getActiveNote(), false);
    else if (k === 't') toggleTheme();
  });

  /* ---------- 打印 1 页 A4 PDF ---------- */
  const btnPrint = $('#btnPrint');
  if (btnPrint) btnPrint.addEventListener('click', () => { window.print(); });
})();
