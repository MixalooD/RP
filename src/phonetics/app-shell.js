/* ===== App Shell: Theme switcher, offline indicator, PWA install & staged updates ===== */
export function initAppShell() {
  const details = document.getElementById('app-tools');
  const install = document.getElementById('app-install');
  const check = document.getElementById('app-check');
  const download = document.getElementById('app-download');
  const website = document.getElementById('app-website');
  const status = document.getElementById('app-status');
  const notice = document.getElementById('app-notice');
  const apply = document.getElementById('app-apply');
  const later = document.getElementById('app-later');
  const offlineBar = document.getElementById('offline-bar');
  const themeMeta = document.getElementById('meta-theme-color');
  const themeBtns = document.querySelectorAll('.theme-seg [data-theme-opt]');
  const offlineReady = 'Все разделы доступны без интернета.';

  /* --- Keep active tab visible in scrollable mobile tabbar --- */
  function centerActiveTab() {
    const active = document.querySelector('.tablist .tab[aria-selected="true"]');
    if (active && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' });
    }
  }
  document.querySelector('.tablist')?.addEventListener('click', () => requestAnimationFrame(centerActiveTab));
  window.addEventListener('hashchange', () => requestAnimationFrame(centerActiveTab));
  requestAnimationFrame(centerActiveTab);

  /* --- Close menu on Escape or outside click --- */
  document.addEventListener('click', e => {
    if (details && details.open && !details.contains(e.target)) details.open = false;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && details && details.open) {
      details.open = false;
      details.querySelector('summary')?.focus();
    }
  });

  /* --- Sky map settings (enabled + animation, with prefers-reduced-motion support) --- */
  const optSkyEnabled = document.getElementById('opt-sky-enabled');
  const optSkyAnim = document.getElementById('opt-sky-anim');
  const SKY_ENABLED_KEY = 'phonetics-sky-enabled';
  const SKY_ANIM_KEY = 'phonetics-sky-anim';

  function loadSkySettings() {
    let rawEn = null;
    let rawAnim = null;
    try {
      rawEn = localStorage.getItem(SKY_ENABLED_KEY);
      rawAnim = localStorage.getItem(SKY_ANIM_KEY);
    } catch {}
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const skyEnabled = rawEn === 'false' || rawEn === '0' ? false : true;
    const skyAnim = rawAnim === 'false' || rawAnim === '0' ? false : rawAnim === 'true' || rawAnim === '1' ? true : !reduced;
    return { skyEnabled, skyAnim };
  }

  let skySettings = loadSkySettings();
  window.__PHONETICS_SKY_SETTINGS__ = skySettings;

  function syncSkySettings(next, persist = true) {
    skySettings = { ...skySettings, ...next };
    window.__PHONETICS_SKY_SETTINGS__ = skySettings;
    if (optSkyEnabled) optSkyEnabled.setAttribute('aria-checked', String(skySettings.skyEnabled));
    if (optSkyAnim) optSkyAnim.setAttribute('aria-checked', String(skySettings.skyAnim));
    if (persist) {
      try {
        localStorage.setItem(SKY_ENABLED_KEY, String(skySettings.skyEnabled));
        localStorage.setItem(SKY_ANIM_KEY, String(skySettings.skyAnim));
      } catch {}
    }
    window.dispatchEvent(new CustomEvent('phonetics:sky-settings', { detail: skySettings }));
  }

  optSkyEnabled?.addEventListener('click', () => syncSkySettings({ skyEnabled: !skySettings.skyEnabled }));
  optSkyAnim?.addEventListener('click', () => syncSkySettings({ skyAnim: !skySettings.skyAnim }));
  window.addEventListener('phonetics:set-sky-enabled', e => {
    if (e.detail && typeof e.detail.skyEnabled === 'boolean') {
      syncSkySettings({ skyEnabled: e.detail.skyEnabled });
    }
  });
  syncSkySettings(skySettings, false);

  /* --- Theme management (auto / light / dark; dark by default) --- */
  const THEME_KEY = 'phonetics-theme-v2';
  function syncThemeColor() {
    if (!themeMeta) return;
    const isDark = document.documentElement.dataset.theme === 'dark' ||
      (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    themeMeta.setAttribute('content', isDark ? '#121419' : '#F3F5F2');
  }
  function applyTheme(mode, persist = false) {
    const clean = (mode === 'auto' || mode === 'light' || mode === 'dark') ? mode : 'dark';
    if (clean === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = clean;
    themeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeOpt === clean)));
    if (persist) {
      try { localStorage.setItem(THEME_KEY, clean); } catch {}
    }
    syncThemeColor();
  }
  themeBtns.forEach(b => b.addEventListener('click', () => applyTheme(b.dataset.themeOpt, true)));
  try { applyTheme(localStorage.getItem(THEME_KEY) || 'dark', false); } catch { applyTheme('dark', false); }
  try {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncThemeColor);
  } catch {}

  /* --- Offline indicator --- */
  function syncOnlineBar() {
    if (offlineBar) offlineBar.hidden = navigator.onLine !== false;
  }
  syncOnlineBar();
  window.addEventListener('online', syncOnlineBar);
  window.addEventListener('offline', syncOnlineBar);

  /* --- PWA installation & Service Worker staged updates (MixalooD/SSL pattern) --- */
  let installPrompt = null;
  let registration = null;
  let readyRevision = null;
  let dismissedRevision = null;
  let checking = false;

  const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (install) install.hidden = isStandalone;

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    if (install) install.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    if (install) install.hidden = true;
    installPrompt = null;
    if (status) status.textContent = 'Приложение установлено. ' + offlineReady;
  });

  if (install) {
    install.addEventListener('click', async () => {
      if (installPrompt) {
        const prompt = installPrompt;
        installPrompt = null;
        try {
          await prompt.prompt();
          return;
        } catch { /* Browser menu also offers installation. */ }
      }
      const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (status) {
        status.textContent = ios
          ? 'В Safari нажмите «Поделиться» → «На экран Домой».'
          : 'В меню браузера выберите «Установить приложение» или «Добавить на главный экран».';
      }
    });
  }

  if (location.protocol === 'file:') {
    if (install) install.hidden = true;
    if (check) check.hidden = true;
    if (download) download.hidden = true;
    if (website) website.hidden = false;
    if (status) status.textContent = 'Скачанная автономная копия. Чтобы установить приложение с обновлениями, откройте опубликованный сайт.';
    return;
  }

  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    if (install) install.hidden = true;
    if (check) check.hidden = true;
    if (status) status.textContent = 'Установка и обновления доступны в защищённом контексте (HTTPS) с поддержкой Service Worker.';
    return;
  }

  async function send(type, revision) {
    const worker = navigator.serviceWorker.controller || registration?.active;
    if (!worker) throw new Error('Service worker is not ready');
    const { port1, port2 } = new MessageChannel();
    let timeout;
    try {
      return await new Promise((resolve, reject) => {
        timeout = setTimeout(() => reject(new Error('Update check timed out')), 18000);
        port1.onmessage = ({ data }) => resolve(data);
        worker.postMessage({ type, revision }, [port2]);
      });
    } finally {
      clearTimeout(timeout);
      port1.close();
    }
  }

  function showUpdate(result, force = false) {
    readyRevision = result.revision;
    if (force || readyRevision !== dismissedRevision) notice.hidden = false;
    status.textContent = 'Новая версия уже скачана.';
  }

  async function checkForUpdates(manual = false) {
    if (!registration?.active || checking) return;
    checking = true;
    check.disabled = true;
    if (manual) status.textContent = 'Проверяем обновления…';
    try {
      const result = await send(navigator.onLine ? 'CHECK_UPDATE' : 'GET_UPDATE');
      if (result.state === 'ready') showUpdate(result, manual);
      else if (result.state === 'current') {
        notice.hidden = true;
        status.textContent = !navigator.onLine
          ? 'Нет сети. ' + offlineReady
          : manual ? 'Установлена актуальная версия.' : offlineReady;
      } else if (manual) {
        status.textContent = 'Не удалось проверить обновления. ' + offlineReady;
      }
    } catch {
      if (manual) status.textContent = 'Не удалось проверить обновления. ' + offlineReady;
    } finally {
      checking = false;
      check.disabled = false;
    }
  }

  check.addEventListener('click', () => checkForUpdates(true));
  later.addEventListener('click', () => {
    dismissedRevision = readyRevision;
    notice.hidden = true;
  });
  apply.addEventListener('click', async () => {
    apply.disabled = true;
    try {
      const result = await send('APPLY_UPDATE', readyRevision);
      if (result.state === 'applied') location.reload();
      else if (result.state === 'ready') showUpdate(result, true);
      else if (result.state === 'current') {
        notice.hidden = true;
        status.textContent = offlineReady;
      } else {
        status.textContent = 'Не удалось применить обновление. Попробуйте ещё раз.';
      }
    } catch {
      status.textContent = 'Не удалось применить обновление. Попробуйте ещё раз.';
    } finally {
      apply.disabled = false;
    }
  });

  navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
    .then(async registered => {
      registration = registered;
      const worker = registered.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !registered.active) {
          status.textContent = 'Не удалось подготовить офлайн-доступ. Обновите страницу при наличии сети.';
        }
      });
      await navigator.serviceWorker.ready;
      status.textContent = navigator.onLine ? offlineReady : 'Нет сети. ' + offlineReady;
      check.disabled = false;
      try {
        const staged = await send('GET_UPDATE');
        if (staged.state === 'ready') showUpdate(staged);
      } finally {
        await checkForUpdates();
      }
    })
    .catch(() => {
      if (!registration?.active) status.textContent = 'Не удалось подготовить офлайн-доступ.';
    });

  if ('serviceWorker' in navigator) {
    let hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      try {
        if (sessionStorage.getItem('phonetics-sw-reloaded') === '1') return;
        sessionStorage.setItem('phonetics-sw-reloaded', '1');
      } catch {}
      location.reload();
    });
  }

  window.addEventListener('online', () => checkForUpdates());
  window.addEventListener('offline', () => {
    if (registration?.active) status.textContent = 'Нет сети. ' + offlineReady;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdates();
  });
  window.setInterval(() => {
    if (document.visibilityState === 'visible') checkForUpdates();
  }, 30 * 60 * 1000);
}
