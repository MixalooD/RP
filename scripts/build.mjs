import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateStudyHtml } from '../src/phonetics/logic.js';
import { LECTURE_QUIZ } from '../src/phonetics/lectures-data.js';
import {
  SKY_BOUNDS,
  CONSTELLATIONS,
  STARS,
  EDGES,
  CROSS_LINKS,
  generateBackgroundStars,
} from '../src/phonetics/sky-data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const checkOnly = process.argv.includes('--check');

const SOURCE_HTML = path.join(ROOT, 'public/assets/aistudio/________j_________1__9e240210.html');
const SHELL_CSS = path.join(ROOT, 'src/phonetics/app-shell.css');
const SHELL_JS = path.join(ROOT, 'src/phonetics/app-shell.js');
const HOME_HTML = path.join(ROOT, 'src/phonetics/home.html');
const HOME_JS = path.join(ROOT, 'src/phonetics/home.js');
const LECTURES_HTML = path.join(ROOT, 'src/phonetics/lectures.html');
const LECTURES_JS = path.join(ROOT, 'src/phonetics/lectures.js');
const OUT_HTML = path.join(ROOT, 'index.html');
const MANIFEST_PATH = path.join(ROOT, 'manifest.webmanifest');

export function buildHtml() {
  const raw = fs.readFileSync(SOURCE_HTML, 'utf8');
  const shellCss = fs.readFileSync(SHELL_CSS, 'utf8');
  const shellJs = fs.readFileSync(SHELL_JS, 'utf8');
  const homeHtml = fs.readFileSync(HOME_HTML, 'utf8').trim();
  const homeJsRaw = fs.readFileSync(HOME_JS, 'utf8');
  if (!homeJsRaw.includes('__SKY_DATA_JSON__')) {
    throw new Error('Could not find __SKY_DATA_JSON__ placeholder in home.js');
  }
  const skyPayload = {
    bounds: SKY_BOUNDS,
    constellations: CONSTELLATIONS,
    stars: STARS,
    edges: EDGES,
    crossLinks: CROSS_LINKS,
    bgStars: generateBackgroundStars(96, SKY_BOUNDS),
  };
  const homeJs = homeJsRaw.replace('__SKY_DATA_JSON__', JSON.stringify(skyPayload));

  const lecturesHtml = fs.readFileSync(LECTURES_HTML, 'utf8').trim();
  const lecturesJsRaw = fs.readFileSync(LECTURES_JS, 'utf8');
  if (!lecturesJsRaw.includes('__LECTURE_QUIZ_JSON__')) {
    throw new Error('Could not find __LECTURE_QUIZ_JSON__ placeholder in lectures.js');
  }
  const lecturesJs = lecturesJsRaw.replace('__LECTURE_QUIZ_JSON__', JSON.stringify(LECTURE_QUIZ));

  // Extract main <style> block (second <style> in original file)
  const styleMatches = [...raw.matchAll(/<style>([\s\S]*?)<\/style>/g)];
  if (styleMatches.length < 2) {
    throw new Error('Could not find main stylesheet in source HTML');
  }
  const baseStyle = styleMatches[0][1];
  const mainStyle = styleMatches[1][1];

  // Extract everything from <div class="wrap tabpanel" id="app" ...> to </body>
  const appStart = raw.indexOf('<div class="wrap tabpanel" id="app"');
  const bodyEnd = raw.lastIndexOf('</body>');
  if (appStart === -1 || bodyEnd === -1) {
    throw new Error('Could not locate tabpanel content in source HTML');
  }
  const bodyInner = raw.slice(appStart, bodyEnd).trim();

  // Split panels from trailing <script> blocks so we can wrap panels cleanly in <main>
  const firstScript = bodyInner.indexOf('<script>');
  if (firstScript === -1) {
    throw new Error('Could not locate inline scripts in source HTML');
  }
  const panelsHtml = bodyInner.slice(0, firstScript).trim();
  const rawScriptsHtml = bodyInner.slice(firstScript).trim();
  const origTabsDecl = "const TABS={j:'app',mfsh:'tab-mfsh',nd:'tab-nd',snd:'tab-snd'};";
  const origFallback1 = "if(!TABS[k]) k='mfsh';";
  const origStoredRead = "if(!TABS[k]){ try{k=localStorage.getItem('j-tab')}catch(e){k=null} }";
  const origFallback2 = "open(TABS[k]?k:'mfsh');";
  if (
    !rawScriptsHtml.includes(origTabsDecl) ||
    !rawScriptsHtml.includes(origFallback1) ||
    !rawScriptsHtml.includes(origStoredRead) ||
    !rawScriptsHtml.includes(origFallback2)
  ) {
    throw new Error('Could not locate TABS router hooks in source inline scripts');
  }
  const scriptsHtml = rawScriptsHtml
    .replace(origTabsDecl, "const TABS={home:'tab-home',j:'app',mfsh:'tab-mfsh',nd:'tab-nd',snd:'tab-snd',lec:'tab-lec'};")
    .replace(origFallback1, "if(!TABS[k]) k='home';")
    .replace(origStoredRead, "if(!TABS[k]){ k='home'; }")
    .replace(origFallback2, "open(TABS[k]?k:'home');");

  const html = `<!doctype html>
<html lang="ru" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Фонема ‹j› и МФШ</title>
<meta name="description" content="Учебные материалы по русской фонетике: карта созвездий курса, варианты фонемы ‹j›, позиции и транскрипция по МФШ, плакаты курса, характеристика звуков, лекции и тесты">
<meta property="og:title" content="Фонема ‹j› и МФШ">
<meta property="og:description" content="Учебные материалы по русской фонетике: карта созвездий курса, варианты фонемы ‹j›, позиции и транскрипция по МФШ, плакаты курса, характеристика звуков, лекции и тесты">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary">
<meta name="phonetics-app" content="1">
<meta name="theme-color" id="meta-theme-color" content="#121419">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Фонетика МФШ">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" href="./icons/icon.svg" type="image/svg+xml">
<link rel="icon" href="./icons/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gentium+Book+Plus:wght@400;700&family=IBM+Plex+Sans:wght@400;500;600&family=Literata:opsz,wght@7..72,500;7..72,700&display=swap">
<style>${baseStyle}</style>
<style>
${mainStyle}
${shellCss}
</style>
</head>
<body>
<header class="tabbar">
  <div class="tabbar-in">
    <span class="brand"><span class="brand-ini" aria-hidden="true">‹j›</span><span class="brand-nm">Фонетика · МФШ</span></span>
    <nav class="tablist" role="tablist" aria-label="Разделы">
      <button type="button" class="tab" role="tab" id="tb-home" data-tab="home" aria-controls="tab-home" aria-selected="true">Главная</button>
      <button type="button" class="tab" role="tab" id="tb-j" data-tab="j" aria-controls="app" aria-selected="false">Фонема <span class="ph">‹j›</span></button>
      <button type="button" class="tab" role="tab" id="tb-mfsh" data-tab="mfsh" aria-controls="tab-mfsh" aria-selected="false">Позиции и МФШ</button>
      <button type="button" class="tab" role="tab" id="tb-nd" data-tab="nd" aria-controls="tab-nd" aria-selected="false">Не для чайников</button>
      <button type="button" class="tab" role="tab" id="tb-snd" data-tab="snd" aria-controls="tab-snd" aria-selected="false">Характеристика звуков</button>
      <button type="button" class="tab" role="tab" id="tb-lec" data-tab="lec" aria-controls="tab-lec" aria-selected="false">Лекции</button>
    </nav>
    <details class="app-tools" id="app-tools">
      <summary>Настройки</summary>
      <div class="app-panel">
        <div class="set-group">
          <span class="set-lbl">Главный экран</span>
          <button type="button" class="set-switch" role="switch" id="opt-sky-enabled" aria-checked="true">
            <span>Карта звёздного неба на главном экране</span>
            <span class="set-track" aria-hidden="true"></span>
          </button>
          <button type="button" class="set-switch" role="switch" id="opt-sky-anim" aria-checked="true">
            <span>Анимация звёздного неба</span>
            <span class="set-track" aria-hidden="true"></span>
          </button>
        </div>
        <div class="theme-row">
          <span class="theme-lbl">Тема чтения</span>
          <div class="theme-seg" role="group" aria-label="Тема чтения">
            <button type="button" data-theme-opt="auto" aria-pressed="false">Авто</button>
            <button type="button" data-theme-opt="light" aria-pressed="false">Светлая</button>
            <button type="button" data-theme-opt="dark" aria-pressed="true">Тёмная</button>
          </div>
        </div>
        <button type="button" id="app-install">Установить</button>
        <button type="button" id="app-check" disabled>Проверить обновления</button>
        <a id="app-download" href="./index.html" download="fonetika-mfsh.html">Скачать HTML</a>
        <a id="app-website" href="./" hidden>Открыть сайт</a>
        <p id="app-status" role="status">Подготавливаем доступ без интернета…</p>
      </div>
    </details>
  </div>
</header>
<div class="offline-bar" id="offline-bar" role="status" hidden>Нет сети — используется сохранённая офлайн-копия.</div>
<main>
${homeHtml}
${panelsHtml}
${lecturesHtml}
</main>
<aside class="app-notice" id="app-notice" aria-label="Обновление приложения" hidden>
  <p role="status">Новая версия уже скачана.</p>
  <div class="notice-btns">
    <button type="button" id="app-apply">Обновить</button>
    <button type="button" id="app-later">Позже</button>
  </div>
</aside>
${scriptsHtml}
<script>
${lecturesJs}
</script>
<script>
${shellJs}
</script>
<script>
${homeJs}
</script>
</body></html>`;

  if (!validateStudyHtml(html)) {
    throw new Error('Generated index.html failed integrity validation for Service Worker');
  }
  return html;
}

function verifyProject() {
  const jsFiles = [
    'server.js',
    'sw.js',
    'src/phonetics/logic.js',
    'src/phonetics/logic.test.js',
    'src/phonetics/sky-data.js',
    'src/phonetics/sky-logic.js',
    'src/phonetics/home.js',
    'src/phonetics/lectures-data.js',
    'src/phonetics/lectures.js',
    'src/phonetics/app-shell.js',
    'scripts/build.mjs',
  ];
  for (const rel of jsFiles) {
    execFileSync(process.execPath, ['--check', path.join(ROOT, rel)], { stdio: 'inherit' });
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  if (!manifest.id || manifest.id === './') {
    throw new Error('manifest.webmanifest must define a distinct repository-scoped id (not "./")');
  }
  if (manifest.start_url !== './' || manifest.scope !== './') {
    throw new Error('manifest.webmanifest start_url and scope must be "./" for GitHub Pages compatibility');
  }

  const built = fs.readFileSync(OUT_HTML, 'utf8');
  if (!validateStudyHtml(built)) {
    throw new Error('index.html failed Service Worker integrity check');
  }

  // Ensure all inline scripts inside index.html parse cleanly
  const inlineScripts = [...built.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  inlineScripts.forEach((m, idx) => {
    try {
      new Function(m[1]);
    } catch (err) {
      throw new Error(`Syntax error in inline script #${idx + 1}: ${err.message}`);
    }
  });
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  if (!checkOnly) {
    const html = buildHtml();
    fs.writeFileSync(OUT_HTML, html, 'utf8');
    console.log(`Built index.html (${Buffer.byteLength(html, 'utf8')} bytes)`);
  }

  verifyProject();
  console.log('Verification passed.');
}
