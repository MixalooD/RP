/* ===== Главный экран: интерактивная карта созвездий (SVG) и классический список тем ===== */
export function initHome(DATA) {
  const homeTab = document.getElementById('tab-home');
  if (!homeTab || !DATA) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const BOUNDS = DATA.bounds;
  const CONSTELLATIONS = DATA.constellations;
  const STARS = DATA.stars;
  const EDGES = DATA.edges;
  const CROSS_LINKS = DATA.crossLinks;
  const BG_STARS = DATA.bgStars;

  const constById = new Map(CONSTELLATIONS.map(c => [c.id, c]));
  const starById = new Map(STARS.map(s => [s.id, s]));

  const mapWrap = document.getElementById('home-map-wrap');
  const listWrap = document.getElementById('home-list-wrap');
  const chipsEl = document.getElementById('sky-chips');
  const stageEl = document.getElementById('sky-stage');
  const svgEl = document.getElementById('sky-svg');
  const skyProgEl = document.getElementById('sky-prog');
  const listProgEl = document.getElementById('hlist-prog');
  const skyViewBtn = document.getElementById('sky-view-toggle');
  const listViewBtn = document.getElementById('list-view-toggle');
  const zoomInBtn = document.getElementById('sky-zoom-in');
  const zoomOutBtn = document.getElementById('sky-zoom-out');
  const resetBtn = document.getElementById('sky-reset');
  const searchInput = document.getElementById('home-search');
  const listGrid = document.getElementById('home-list-grid');
  const listEmpty = document.getElementById('home-list-empty');
  const resetProgBtn = document.getElementById('home-progress-reset');

  const previewEl = document.getElementById('sky-preview');
  const pvConstEl = document.getElementById('sky-pv-const');
  const pvTitleEl = document.getElementById('sky-pv-title');
  const pvDescEl = document.getElementById('sky-pv-desc');
  const pvStatusEl = document.getElementById('sky-pv-status');
  const pvMarkBtn = document.getElementById('sky-pv-mark');
  const pvOpenBtn = document.getElementById('sky-pv-open');
  const pvCloseBtn = document.getElementById('sky-pv-close');

  const PROGRESS_KEY = 'phonetics-progress-v1';
  const MIN_SCALE = 0.55;
  const MAX_SCALE = 2.8;

  const completed = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]');
    if (Array.isArray(saved)) saved.forEach(id => { if (starById.has(id)) completed.add(id); });
  } catch {}

  function saveProgress() {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify([...completed])); } catch {}
  }

  let skyEnabled = true;
  let skyAnim = true;
  let activeConst = 'all';
  let selectedStarId = null;
  let cam = { x: 0, y: 0, scale: 1 };
  let animRaf = 0;
  let viewport = { width: 1100, height: 640 };

  const prefersReduced = () =>
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function readViewport() {
    const r = stageEl.getBoundingClientRect();
    if (r.width > 100 && r.height > 100) {
      viewport = { width: r.width, height: r.height };
    }
    return viewport;
  }

  function computeOverviewCamera() {
    const vw = Math.max(200, viewport.width);
    const vh = Math.max(200, viewport.height);
    const pad = vw < 640 ? 18 : 34;
    const fit = Math.min((vw - pad * 2) / BOUNDS.width, (vh - pad * 2) / BOUNDS.height);
    const scale = clamp(fit, MIN_SCALE, 1.35);
    return {
      x: (vw - BOUNDS.width * scale) / 2,
      y: (vh - BOUNDS.height * scale) / 2,
      scale,
    };
  }

  function clampCamera(next) {
    const vw = Math.max(200, viewport.width);
    const vh = Math.max(200, viewport.height);
    const scale = clamp(next.scale, MIN_SCALE, MAX_SCALE);
    const marginX = vw * 0.42;
    const marginY = vh * 0.42;
    const minX = vw - BOUNDS.width * scale - marginX;
    const maxX = marginX;
    const minY = vh - BOUNDS.height * scale - marginY;
    const maxY = marginY;
    return {
      x: minX <= maxX ? clamp(next.x, minX, maxX) : (vw - BOUNDS.width * scale) / 2,
      y: minY <= maxY ? clamp(next.y, minY, maxY) : (vh - BOUNDS.height * scale) / 2,
      scale,
    };
  }

  function zoomAtPoint(factor, ax, ay) {
    const nextScale = clamp(cam.scale * factor, MIN_SCALE, MAX_SCALE);
    const ratio = nextScale / cam.scale;
    return clampCamera({
      x: ax - (ax - cam.x) * ratio,
      y: ay - (ay - cam.y) * ratio,
      scale: nextScale,
    });
  }

  function computeConstellationCamera(cid) {
    const members = STARS.filter(s => s.constellation === cid);
    if (!members.length) return computeOverviewCamera();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const s of members) {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    }
    const padX = 115;
    const padY = 95;
    const boxW = Math.max(220, maxX - minX + padX * 2);
    const boxH = Math.max(180, maxY - minY + padY * 2);
    const vw = Math.max(200, viewport.width);
    const vh = Math.max(200, viewport.height);
    const targetScale = clamp(Math.min(vw / boxW, vh / boxH), MIN_SCALE, 2.05);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    return clampCamera({
      x: vw / 2 - cx * targetScale,
      y: vh / 2 - cy * targetScale,
      scale: targetScale,
    });
  }

  function svgElCreate(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  /* --- Build constellation filter chips --- */
  CONSTELLATIONS.forEach(c => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sky-chip';
    btn.dataset.cid = c.id;
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = `<span class="sky-chip-dot" style="background:${c.color}" aria-hidden="true"></span><span>${c.short}</span>`;
    chipsEl.appendChild(btn);
  });

  /* --- Build SVG scene --- */
  let worldG;
  const starNodes = new Map();
  const edgeNodes = [];

  function buildSvg() {
    svgEl.innerHTML = '';

    const defs = svgElCreate('defs');
    const skyGrad = svgElCreate('radialGradient', { id: 'sky-bg-grad', cx: '48%', cy: '44%', r: '72%' });
    skyGrad.appendChild(svgElCreate('stop', { offset: '0%', 'stop-color': '#131C38' }));
    skyGrad.appendChild(svgElCreate('stop', { offset: '55%', 'stop-color': '#0A1022' }));
    skyGrad.appendChild(svgElCreate('stop', { offset: '100%', 'stop-color': '#050812' }));
    defs.appendChild(skyGrad);

    CONSTELLATIONS.forEach(c => {
      const g = svgElCreate('radialGradient', { id: `neb-${c.id}`, cx: '50%', cy: '50%', r: '50%' });
      g.appendChild(svgElCreate('stop', { offset: '0%', 'stop-color': c.color, 'stop-opacity': '0.16' }));
      g.appendChild(svgElCreate('stop', { offset: '65%', 'stop-color': c.color, 'stop-opacity': '0.04' }));
      g.appendChild(svgElCreate('stop', { offset: '100%', 'stop-color': c.color, 'stop-opacity': '0' }));
      defs.appendChild(g);
    });
    svgEl.appendChild(defs);

    // Backdrop rect covering viewport
    svgEl.appendChild(svgElCreate('rect', { class: 'sky-backdrop', width: '100%', height: '100%', fill: 'url(#sky-bg-grad)' }));

    worldG = svgElCreate('g', { class: 'sky-world' });

    // Soft nebula clouds behind each constellation
    const nebG = svgElCreate('g', { class: 'sky-nebulae', 'pointer-events': 'none' });
    CONSTELLATIONS.forEach(c => {
      const members = STARS.filter(s => s.constellation === c.id);
      if (!members.length) return;
      const cx = members.reduce((a, s) => a + s.x, 0) / members.length;
      const cy = members.reduce((a, s) => a + s.y, 0) / members.length;
      nebG.appendChild(svgElCreate('ellipse', {
        cx: Math.round(cx),
        cy: Math.round(cy),
        rx: 225,
        ry: 150,
        fill: `url(#neb-${c.id})`,
      }));
    });
    worldG.appendChild(nebG);

    // Decorative twinkling background stars
    const bgG = svgElCreate('g', { class: 'sky-bgstars', 'pointer-events': 'none' });
    BG_STARS.forEach(b => {
      bgG.appendChild(svgElCreate('circle', {
        cx: b.x,
        cy: b.y,
        r: b.r,
        opacity: b.o,
        class: `bg-star tw-${b.g}`,
      }));
    });
    worldG.appendChild(bgG);

    // Dashed semantic cross-links
    const crossG = svgElCreate('g', { class: 'sky-cross-links', 'pointer-events': 'none' });
    CROSS_LINKS.forEach(link => {
      const a = starById.get(link.from);
      const b = starById.get(link.to);
      if (!a || !b) return;
      const line = svgElCreate('line', {
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        class: 'sky-edge is-cross',
        'data-from': link.from,
        'data-to': link.to,
      });
      crossG.appendChild(line);
      edgeNodes.push({ el: line, from: link.from, to: link.to, cross: true, color: constById.get(a.constellation).color });
    });
    worldG.appendChild(crossG);

    // Solid constellation edges
    const edgesG = svgElCreate('g', { class: 'sky-edges', 'pointer-events': 'none' });
    EDGES.forEach(([fromId, toId]) => {
      const a = starById.get(fromId);
      const b = starById.get(toId);
      if (!a || !b) return;
      const col = constById.get(a.constellation).color;
      const line = svgElCreate('line', {
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        stroke: col,
        class: 'sky-edge is-solid',
        'data-from': fromId,
        'data-to': toId,
        'data-cid': a.constellation,
      });
      edgesG.appendChild(line);
      edgeNodes.push({ el: line, from: fromId, to: toId, cross: false, color: col, cid: a.constellation });
    });
    worldG.appendChild(edgesG);

    // Constellation titles
    const labelsG = svgElCreate('g', { class: 'sky-const-labels', 'pointer-events': 'none' });
    CONSTELLATIONS.forEach(c => {
      const t = svgElCreate('text', {
        x: c.labelPos.x,
        y: c.labelPos.y,
        fill: c.color,
        class: 'sky-const-lbl',
        'text-anchor': 'middle',
        'data-cid': c.id,
      });
      t.textContent = c.name.toUpperCase().replace('‹J›', '‹j›');
      labelsG.appendChild(t);
    });
    worldG.appendChild(labelsG);

    // Interactive stars
    const starsG = svgElCreate('g', { class: 'sky-stars' });
    STARS.forEach(s => {
      const c = constById.get(s.constellation);
      const rCore = s.tier === 1 ? 8.5 : s.tier === 2 ? 6.4 : 4.8;
      const g = svgElCreate('g', {
        class: `sky-star tier-${s.tier}`,
        transform: `translate(${s.x}, ${s.y})`,
        role: 'button',
        tabindex: '0',
        'aria-label': `${s.title} (${c.name})`,
        'data-star': s.id,
        'data-cid': s.constellation,
      });

      // Invisible comfortable touch target
      g.appendChild(svgElCreate('circle', { r: 22, class: 'star-hit' }));
      // Selection pulse ring
      g.appendChild(svgElCreate('circle', { r: rCore + 8, stroke: c.color, class: 'star-sel-ring' }));
      // Completion outer halo
      g.appendChild(svgElCreate('circle', { r: rCore + 6, fill: c.color, class: 'star-aura' }));

      // 4-point celestial sparkle for tier-1 main stars
      if (s.tier === 1) {
        const sp = rCore + 7;
        g.appendChild(svgElCreate('path', {
          d: `M 0 ${-sp} L 1.7 -1.7 L ${sp} 0 L 1.7 1.7 L 0 ${sp} L -1.7 1.7 L ${-sp} 0 L -1.7 -1.7 Z`,
          fill: c.color,
          class: 'star-spark',
        }));
      }

      // Main star disc
      g.appendChild(svgElCreate('circle', { r: rCore, fill: c.color, class: 'star-core' }));
      // Crisp bright center
      g.appendChild(svgElCreate('circle', { r: Math.max(2, rCore * 0.44), fill: '#FFFFFF', class: 'star-center' }));

      // Star label
      const lbl = svgElCreate('text', {
        x: 0,
        y: s.labelDy || 20,
        'text-anchor': 'middle',
        class: `star-lbl tier-${s.tier}`,
      });
      lbl.textContent = s.short;
      g.appendChild(lbl);

      starsG.appendChild(g);
      starNodes.set(s.id, g);
    });
    worldG.appendChild(starsG);
    svgEl.appendChild(worldG);
  }

  function applyCameraTransform() {
    if (!worldG) return;
    worldG.setAttribute('transform', `translate(${cam.x.toFixed(2)}, ${cam.y.toFixed(2)}) scale(${cam.scale.toFixed(4)})`);
    if (selectedStarId && !previewEl.hidden) {
      positionPreviewCard(starById.get(selectedStarId));
    }
  }

  function animateCameraTo(target) {
    if (animRaf) cancelAnimationFrame(animRaf);
    const clamped = clampCamera(target);
    if (!skyAnim || prefersReduced()) {
      cam = clamped;
      applyCameraTransform();
      return;
    }
    const start = { ...cam };
    const t0 = performance.now();
    const dur = 420;
    function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      cam = {
        x: start.x + (clamped.x - start.x) * ease,
        y: start.y + (clamped.y - start.y) * ease,
        scale: start.scale + (clamped.scale - start.scale) * ease,
      };
      applyCameraTransform();
      if (p < 1) animRaf = requestAnimationFrame(step);
      else animRaf = 0;
    }
    animRaf = requestAnimationFrame(step);
  }

  function updateProgressVisuals() {
    const doneCount = completed.size;
    const total = STARS.length;
    if (skyProgEl) skyProgEl.textContent = `${doneCount} / ${total}`;
    if (listProgEl) listProgEl.textContent = `Изучено ${doneCount} из ${total}`;

    starNodes.forEach((g, id) => {
      g.classList.toggle('is-done', completed.has(id));
      g.classList.toggle('is-selected', id === selectedStarId);
      const s = starById.get(id);
      g.classList.toggle('is-dim', activeConst !== 'all' && s.constellation !== activeConst);
    });

    edgeNodes.forEach(e => {
      const bothDone = completed.has(e.from) && completed.has(e.to);
      e.el.classList.toggle('is-lit', bothDone);
      if (bothDone && e.cross) e.el.style.stroke = e.color;
      else if (e.cross) e.el.style.stroke = '';
      const fromStar = starById.get(e.from);
      const toStar = starById.get(e.to);
      const dim = activeConst !== 'all' && fromStar.constellation !== activeConst && toStar.constellation !== activeConst;
      e.el.classList.toggle('is-dim', dim);
    });

    svgEl.querySelectorAll('.sky-const-lbl').forEach(lbl => {
      lbl.classList.toggle('is-dim', activeConst !== 'all' && lbl.dataset.cid !== activeConst);
    });

    if (selectedStarId && !previewEl.hidden) {
      renderPreviewStatus(selectedStarId);
    }
  }

  function renderPreviewStatus(starId) {
    const isDone = completed.has(starId);
    pvStatusEl.textContent = isDone ? 'Изучено' : 'Не изучено';
    pvStatusEl.classList.toggle('is-done', isDone);
    pvMarkBtn.textContent = isDone ? 'Снять отметку' : 'Отметить пройденной';
  }

  function positionPreviewCard(star) {
    if (!star || previewEl.hidden) return;
    if (viewport.width <= 700) {
      previewEl.style.left = '';
      previewEl.style.top = '';
      return;
    }
    const sx = star.x * cam.scale + cam.x;
    const sy = star.y * cam.scale + cam.y;
    const cardW = 316;
    const cardH = previewEl.offsetHeight || 195;
    const pad = 16;
    let left = sx + 22;
    if (left + cardW > viewport.width - pad) left = sx - cardW - 22;
    left = clamp(left, pad, Math.max(pad, viewport.width - cardW - pad));
    let top = sy - cardH / 2;
    top = clamp(top, pad, Math.max(pad, viewport.height - cardH - 64));
    previewEl.style.left = `${Math.round(left)}px`;
    previewEl.style.top = `${Math.round(top)}px`;
  }

  function openPreview(starId) {
    const star = starById.get(starId);
    if (!star) return;
    const c = constById.get(star.constellation);
    selectedStarId = starId;
    pvConstEl.innerHTML = `<span class="sky-chip-dot" style="background:${c.color}" aria-hidden="true"></span><span>${c.name}</span>`;
    pvTitleEl.textContent = star.title;
    pvDescEl.textContent = star.desc;
    renderPreviewStatus(starId);
    previewEl.hidden = false;
    updateProgressVisuals();
    positionPreviewCard(star);
  }

  function closePreview() {
    selectedStarId = null;
    previewEl.hidden = true;
    updateProgressVisuals();
  }

  function navigateToStar(starId) {
    const star = starById.get(starId);
    if (!star) return;
    completed.add(starId);
    saveProgress();
    updateProgressVisuals();
    renderClassicList();

    const { tab, lecPart, trnStation, anchor } = star.target;
    const tabBtn = document.getElementById(`tb-${tab}`);
    if (tabBtn) tabBtn.click();

    if (tab === 'lec' && lecPart) {
      const partBtn = document.querySelector(`#lec-filter [data-part="${lecPart}"]`);
      if (partBtn) partBtn.click();
    }
    if (tab === 'trn' && trnStation) {
      window.dispatchEvent(new CustomEvent('phonetics:open-training', { detail: { station: trnStation } }));
    }

    if (anchor) {
      requestAnimationFrame(() => {
        const targetEl = document.getElementById(anchor);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
        }
      });
    }
  }

  /* --- Classic searchable list renderer --- */
  function renderClassicList() {
    const q = (searchInput?.value || '').trim().toLowerCase();
    const filtered = q
      ? STARS.filter(s =>
          s.title.toLowerCase().includes(q) ||
          s.short.toLowerCase().includes(q) ||
          s.desc.toLowerCase().includes(q) ||
          constById.get(s.constellation).name.toLowerCase().includes(q)
        )
      : STARS;

    listGrid.innerHTML = '';
    let renderedGroups = 0;

    CONSTELLATIONS.forEach(c => {
      const items = filtered.filter(s => s.constellation === c.id);
      if (!items.length) return;
      renderedGroups++;

      const card = document.createElement('section');
      card.className = 'hlist-card';
      const doneInGroup = items.filter(s => completed.has(s.id)).length;
      card.innerHTML = `
        <div class="hlist-head">
          <span class="hlist-dot" style="background:${c.color}" aria-hidden="true"></span>
          <div class="hlist-ttl">
            <h2>${c.name}</h2>
            <p>${c.description}</p>
          </div>
          <span class="hlist-cnt">${doneInGroup}/${items.length}</span>
        </div>
        <ul class="hlist-items"></ul>`;

      const ul = card.querySelector('.hlist-items');
      items.forEach(s => {
        const isDone = completed.has(s.id);
        const li = document.createElement('li');
        li.className = `hlist-item${isDone ? ' is-done' : ''}`;
        li.innerHTML = `
          <button type="button" class="hlist-check" data-toggle-done="${s.id}" aria-pressed="${isDone}" title="${isDone ? 'Снять отметку' : 'Отметить пройденной'}">
            ${isDone ? '✓' : ''}
          </button>
          <button type="button" class="hlist-open" data-open-star="${s.id}">
            <strong>${s.title}</strong>
            <span>${s.desc}</span>
          </button>`;
        ul.appendChild(li);
      });
      listGrid.appendChild(card);
    });

    listEmpty.hidden = renderedGroups > 0;
  }

  /* --- Sync sky settings (enabled + animations) --- */
  function applySettings(next) {
    skyEnabled = Boolean(next.skyEnabled);
    skyAnim = Boolean(next.skyAnim);
    mapWrap.hidden = !skyEnabled;
    listWrap.hidden = skyEnabled;
    homeTab.dataset.skyAnim = skyAnim ? 'on' : 'off';
    if (skyEnabled) {
      requestAnimationFrame(() => {
        readViewport();
        cam = activeConst === 'all' ? computeOverviewCamera() : computeConstellationCamera(activeConst);
        applyCameraTransform();
      });
    } else {
      closePreview();
      renderClassicList();
    }
  }

  function requestToggleSkyEnabled(nextVal) {
    window.dispatchEvent(new CustomEvent('phonetics:set-sky-enabled', { detail: { skyEnabled: nextVal } }));
  }

  /* --- Pointer pan & pinch-to-zoom --- */
  const pointers = new Map();
  let dragStart = null;
  let movedEnough = false;
  let pinchStart = null;
  let downStarId = null;

  svgEl.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      const starG = e.target && e.target.closest ? e.target.closest('[data-star]') : null;
      downStarId = starG ? starG.dataset.star : null;
      dragStart = { x: e.clientX, y: e.clientY, camX: cam.x, camY: cam.y, pointerId: e.pointerId };
      movedEnough = false;
    } else if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      const rect = stageEl.getBoundingClientRect();
      pinchStart = {
        dist: Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1,
        midX: (p1.x + p2.x) / 2 - rect.left,
        midY: (p1.y + p2.y) / 2 - rect.top,
        cam: { ...cam },
      };
      dragStart = null;
      downStarId = null;
      if (svgEl.setPointerCapture) {
        try { svgEl.setPointerCapture(e.pointerId); } catch {}
      }
    }
  });

  svgEl.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 2 && pinchStart) {
      const [p1, p2] = [...pointers.values()];
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
      const factor = dist / pinchStart.dist;
      const nextScale = clamp(pinchStart.cam.scale * factor, MIN_SCALE, MAX_SCALE);
      const ratio = nextScale / pinchStart.cam.scale;
      cam = clampCamera({
        x: pinchStart.midX - (pinchStart.midX - pinchStart.cam.x) * ratio,
        y: pinchStart.midY - (pinchStart.midY - pinchStart.cam.y) * ratio,
        scale: nextScale,
      });
      movedEnough = true;
      applyCameraTransform();
      return;
    }

    if (pointers.size === 1 && dragStart) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (!movedEnough && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
        movedEnough = true;
        if (svgEl.setPointerCapture) {
          try { svgEl.setPointerCapture(e.pointerId); } catch {}
        }
      }
      if (movedEnough) {
        if (animRaf) cancelAnimationFrame(animRaf);
        cam = clampCamera({ x: dragStart.camX + dx, y: dragStart.camY + dy, scale: cam.scale });
        applyCameraTransform();
      }
    }
  });

  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    if (pointers.size === 0) dragStart = null;
  }
  svgEl.addEventListener('pointerup', endPointer);
  svgEl.addEventListener('pointercancel', endPointer);

  svgEl.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = stageEl.getBoundingClientRect();
    const ax = e.clientX - rect.left;
    const ay = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    if (animRaf) cancelAnimationFrame(animRaf);
    cam = zoomAtPoint(factor, ax, ay);
    applyCameraTransform();
  }, { passive: false });

  svgEl.addEventListener('click', e => {
    if (movedEnough) {
      movedEnough = false;
      downStarId = null;
      return;
    }
    const starG = e.target && e.target.closest ? e.target.closest('[data-star]') : null;
    const targetId = starG ? starG.dataset.star : downStarId;
    downStarId = null;
    if (targetId) {
      openPreview(targetId);
    } else {
      closePreview();
    }
  });

  svgEl.addEventListener('keydown', e => {
    const starG = e.target.closest('[data-star]');
    if (starG && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      openPreview(starG.dataset.star);
    } else if (e.key === 'Escape' && !previewEl.hidden) {
      closePreview();
    }
  });

  /* --- Constellation focus chips --- */
  chipsEl.addEventListener('click', e => {
    const btn = e.target.closest('[data-cid]');
    if (!btn) return;
    activeConst = btn.dataset.cid;
    chipsEl.querySelectorAll('[data-cid]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    closePreview();
    readViewport();
    animateCameraTo(activeConst === 'all' ? computeOverviewCamera() : computeConstellationCamera(activeConst));
    updateProgressVisuals();
  });

  /* --- Zoom & reset controls --- */
  zoomInBtn.addEventListener('click', () => {
    readViewport();
    animateCameraTo(zoomAtPoint(1.28, viewport.width / 2, viewport.height / 2));
  });
  zoomOutBtn.addEventListener('click', () => {
    readViewport();
    animateCameraTo(zoomAtPoint(1 / 1.28, viewport.width / 2, viewport.height / 2));
  });
  resetBtn.addEventListener('click', () => {
    activeConst = 'all';
    chipsEl.querySelectorAll('[data-cid]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cid === 'all')));
    closePreview();
    readViewport();
    animateCameraTo(computeOverviewCamera());
    updateProgressVisuals();
  });

  /* --- Preview card buttons --- */
  pvCloseBtn.addEventListener('click', closePreview);
  pvOpenBtn.addEventListener('click', () => {
    if (selectedStarId) navigateToStar(selectedStarId);
  });
  pvMarkBtn.addEventListener('click', () => {
    if (!selectedStarId) return;
    if (completed.has(selectedStarId)) completed.delete(selectedStarId);
    else completed.add(selectedStarId);
    saveProgress();
    updateProgressVisuals();
    renderClassicList();
  });

  /* --- Quick Map / List toggle buttons --- */
  skyViewBtn.addEventListener('click', () => requestToggleSkyEnabled(false));
  listViewBtn.addEventListener('click', () => requestToggleSkyEnabled(true));

  /* --- Classic list events --- */
  searchInput?.addEventListener('input', renderClassicList);
  listGrid.addEventListener('click', e => {
    const checkBtn = e.target.closest('[data-toggle-done]');
    if (checkBtn) {
      const id = checkBtn.dataset.toggleDone;
      if (completed.has(id)) completed.delete(id);
      else completed.add(id);
      saveProgress();
      updateProgressVisuals();
      renderClassicList();
      return;
    }
    const openBtn = e.target.closest('[data-open-star]');
    if (openBtn) {
      navigateToStar(openBtn.dataset.openStar);
    }
  });
  resetProgBtn?.addEventListener('click', () => {
    completed.clear();
    saveProgress();
    updateProgressVisuals();
    renderClassicList();
  });

  /* --- Settings & Resize sync --- */
  window.addEventListener('phonetics:sky-settings', e => {
    if (e.detail) applySettings(e.detail);
  });

  window.addEventListener('resize', () => {
    if (homeTab.hidden || !skyEnabled) return;
    readViewport();
    cam = activeConst === 'all' ? computeOverviewCamera() : computeConstellationCamera(activeConst);
    applyCameraTransform();
  });

  if (typeof ResizeObserver === 'function') {
    let lastW = 0, lastH = 0;
    const ro = new ResizeObserver(entries => {
      if (homeTab.hidden || !skyEnabled) return;
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 100 || rect.height < 100) return;
      if (Math.abs(rect.width - lastW) < 2 && Math.abs(rect.height - lastH) < 2) return;
      lastW = rect.width;
      lastH = rect.height;
      viewport = { width: rect.width, height: rect.height };
      cam = activeConst === 'all' ? computeOverviewCamera() : computeConstellationCamera(activeConst);
      applyCameraTransform();
    });
    ro.observe(stageEl);
  }

  document.getElementById('tb-home')?.addEventListener('click', () => {
    if (!skyEnabled) return;
    requestAnimationFrame(() => {
      readViewport();
      cam = activeConst === 'all' ? computeOverviewCamera() : computeConstellationCamera(activeConst);
      applyCameraTransform();
    });
  });

  /* --- Initial render --- */
  buildSvg();
  renderClassicList();
  const initialSettings = window.__PHONETICS_SKY_SETTINGS__ || {
    skyEnabled: true,
    skyAnim: !prefersReduced(),
  };
  applySettings(initialSettings);
  updateProgressVisuals();
}
