/* ===== Pure decoupled camera, search, progress, and settings logic for the Star Map ===== */

export const MIN_SCALE = 0.55;
export const MAX_SCALE = 2.8;

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function computeOverviewCamera(viewport, bounds) {
  const vw = Math.max(200, viewport.width || 1100);
  const vh = Math.max(200, viewport.height || 620);
  const bw = bounds.width || 1400;
  const bh = bounds.height || 860;
  const pad = vw < 640 ? 18 : 34;
  const fit = Math.min((vw - pad * 2) / bw, (vh - pad * 2) / bh);
  const scale = clamp(fit, MIN_SCALE, 1.35);
  const x = (vw - bw * scale) / 2;
  const y = (vh - bh * scale) / 2;
  return { x, y, scale };
}

export function clampCamera(cam, viewport, bounds) {
  const vw = Math.max(200, viewport.width || 1100);
  const vh = Math.max(200, viewport.height || 620);
  const bw = bounds.width || 1400;
  const bh = bounds.height || 860;
  const scale = clamp(cam.scale, MIN_SCALE, MAX_SCALE);
  const marginX = vw * 0.42;
  const marginY = vh * 0.42;
  const minX = vw - bw * scale - marginX;
  const maxX = marginX;
  const minY = vh - bh * scale - marginY;
  const maxY = marginY;
  return {
    x: minX <= maxX ? clamp(cam.x, minX, maxX) : (vw - bw * scale) / 2,
    y: minY <= maxY ? clamp(cam.y, minY, maxY) : (vh - bh * scale) / 2,
    scale,
  };
}

export function zoomAtPoint(cam, factor, anchorX, anchorY, viewport, bounds) {
  const nextScale = clamp(cam.scale * factor, MIN_SCALE, MAX_SCALE);
  const ratio = nextScale / cam.scale;
  const nextX = anchorX - (anchorX - cam.x) * ratio;
  const nextY = anchorY - (anchorY - cam.y) * ratio;
  return clampCamera({ x: nextX, y: nextY, scale: nextScale }, viewport, bounds);
}

export function computeConstellationCamera(constellationId, stars, viewport, bounds) {
  const members = stars.filter(s => s.constellation === constellationId);
  if (!members.length) return computeOverviewCamera(viewport, bounds);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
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
  const vw = Math.max(200, viewport.width || 1100);
  const vh = Math.max(200, viewport.height || 620);
  const targetScale = clamp(Math.min(vw / boxW, vh / boxH), MIN_SCALE, 2.05);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return clampCamera(
    {
      x: vw / 2 - cx * targetScale,
      y: vh / 2 - cy * targetScale,
      scale: targetScale,
    },
    viewport,
    bounds
  );
}

export function resolveSkySettings(storedEnabled, storedAnim, prefersReducedMotion = false) {
  const skyEnabled = storedEnabled === 'false' || storedEnabled === '0' ? false : true;
  let skyAnim;
  if (storedAnim === 'false' || storedAnim === '0') skyAnim = false;
  else if (storedAnim === 'true' || storedAnim === '1') skyAnim = true;
  else skyAnim = !prefersReducedMotion;
  return { skyEnabled, skyAnim };
}

export function filterTopicsByQuery(stars, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return stars;
  return stars.filter(
    s =>
      s.title.toLowerCase().includes(q) ||
      s.short.toLowerCase().includes(q) ||
      s.desc.toLowerCase().includes(q)
  );
}

export function computeProgressStats(stars, completedIds) {
  const doneSet = completedIds instanceof Set ? completedIds : new Set(completedIds || []);
  let done = 0;
  for (const s of stars) {
    if (doneSet.has(s.id)) done++;
  }
  const total = stars.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return { done, total, pct };
}
