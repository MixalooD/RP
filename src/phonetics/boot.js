/* ===== Runtime module loader for GitHub Pages & local preview (zero build drift) ===== */
import { LECTURE_QUIZ } from './lectures-data.js';
import {
  SKY_BOUNDS,
  CONSTELLATIONS,
  STARS,
  EDGES,
  CROSS_LINKS,
  generateBackgroundStars,
} from './sky-data.js';
import { initLectures } from './lectures.js';
import { initTraining } from './training.js';
import { initAppShell } from './app-shell.js';
import { initHome } from './home.js';

const SOURCE_HTML_URL = new URL('../../public/assets/aistudio/________j_________1__9e240210.html', import.meta.url).href;
const HOME_HTML_URL = new URL('./home.html', import.meta.url).href;
const LECTURES_HTML_URL = new URL('./lectures.html', import.meta.url).href;
const TRAINING_HTML_URL = new URL('./training.html', import.meta.url).href;

async function fetchText(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Failed to load ${url} (${res.status})`);
  return res.text();
}

function patchRouterScripts(rawScriptsHtml) {
  const origTabsDecl = "const TABS={j:'app',mfsh:'tab-mfsh',nd:'tab-nd',snd:'tab-snd'};";
  const origFallback1 = "if(!TABS[k]) k='mfsh';";
  const origStoredRead = "if(!TABS[k]){ try{k=localStorage.getItem('j-tab')}catch(e){k=null} }";
  const origFallback2 = "open(TABS[k]?k:'mfsh');";

  return rawScriptsHtml
    .replace(origTabsDecl, "const TABS={home:'tab-home',j:'app',mfsh:'tab-mfsh',nd:'tab-nd',snd:'tab-snd',lec:'tab-lec',trn:'tab-trn',terms:'tab-terms'};")
    .replace(origFallback1, "if(!TABS[k]) k='home';")
    .replace(origStoredRead, "if(!TABS[k]){ k='home'; }")
    .replace(origFallback2, "open(TABS[k]?k:'home');");
}

function executeInlineScripts(scriptsHtml) {
  const matches = [...scriptsHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  for (const m of matches) {
    const s = document.createElement('script');
    s.textContent = m[1];
    document.body.appendChild(s);
  }
}

async function boot() {
  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  try {
    const [sourceRaw, homeHtml, lecturesHtml, trainingHtml] = await Promise.all([
      fetchText(SOURCE_HTML_URL),
      fetchText(HOME_HTML_URL),
      fetchText(LECTURES_HTML_URL),
      fetchText(TRAINING_HTML_URL),
    ]);

    // Insert base and course panel stylesheets BEFORE app-shell.css so shell/theme overrides win
    const styleMatches = [...sourceRaw.matchAll(/<style>([\s\S]*?)<\/style>/g)];
    const shellLink = document.getElementById('app-shell-css');
    if (styleMatches.length >= 2) {
      const styleEl = document.createElement('style');
      styleEl.id = 'phonetics-base-css';
      styleEl.textContent = `${styleMatches[0][1]}\n${styleMatches[1][1]}`;
      if (shellLink && shellLink.parentNode) {
        shellLink.parentNode.insertBefore(styleEl, shellLink);
      } else {
        document.head.appendChild(styleEl);
      }
    }

    const appStart = sourceRaw.indexOf('<div class="wrap tabpanel" id="app"');
    const bodyEnd = sourceRaw.lastIndexOf('</body>');
    if (appStart === -1 || bodyEnd === -1) {
      throw new Error('Could not locate base panels in source document');
    }
    const bodyInner = sourceRaw.slice(appStart, bodyEnd).trim();
    const firstScript = bodyInner.indexOf('<script>');
    if (firstScript === -1) {
      throw new Error('Could not locate base scripts in source document');
    }

    const panelsHtml = bodyInner.slice(0, firstScript).trim();
    const scriptsHtml = patchRouterScripts(bodyInner.slice(firstScript).trim());

    mainEl.innerHTML = `${homeHtml.trim()}\n${panelsHtml}\n${lecturesHtml.trim()}\n${trainingHtml.trim()}\n<section id="tab-terms" class="tabpanel" role="tabpanel" aria-labelledby="tb-terms" hidden><iframe title="Тренажёр по фонетике: 58 карточек" src="./src/phonetics/terms-trainer.html" loading="lazy" style="display:block;width:100%;height:calc(100dvh - 66px);min-height:420px;border:0" ></iframe></section>`;

    // Initialize in exact dependency order: tab router & labs -> lectures -> training -> shell/settings -> star map home
    executeInlineScripts(scriptsHtml);
    initLectures(LECTURE_QUIZ);
    initTraining();
    initAppShell();
    initHome({
      bounds: SKY_BOUNDS,
      constellations: CONSTELLATIONS,
      stars: STARS,
      edges: EDGES,
      crossLinks: CROSS_LINKS,
      bgStars: generateBackgroundStars(96, SKY_BOUNDS),
    });
  } catch (err) {
    console.error('Boot error:', err);
    mainEl.innerHTML = `
      <div style="max-width:640px;margin:64px auto;padding:24px;border-radius:14px;background:#1A1D24;border:1px solid #2C313E;color:#EBEDF2;font-family:'IBM Plex Sans',system-ui,sans-serif">
        <h2 style="margin:0 0 8px;font-size:20px">Не удалось загрузить материалы</h2>
        <p style="margin:0 0 16px;color:#A1A9B8;line-height:1.5">Проверьте подключение к сети и обновите страницу.</p>
        <button type="button" onclick="location.reload()" style="padding:9px 16px;border-radius:8px;border:0;background:#EBEDF2;color:#121419;font-weight:600;cursor:pointer">Обновить</button>
      </div>`;
  }
}

boot();
