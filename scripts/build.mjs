import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateStudyHtml } from '../src/phonetics/logic.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const INDEX_PATH = path.join(ROOT, 'index.html');
const MANIFEST_PATH = path.join(ROOT, 'manifest.webmanifest');

const REQUIRED_FILES = [
  'index.html',
  'sw.js',
  'manifest.webmanifest',
  'server.js',
  'src/phonetics/boot.js',
  'src/phonetics/app-shell.css',
  'src/phonetics/app-shell.js',
  'src/phonetics/home.html',
  'src/phonetics/home.js',
  'src/phonetics/sky-data.js',
  'src/phonetics/sky-logic.js',
  'src/phonetics/lectures.html',
  'src/phonetics/lectures.js',
  'src/phonetics/lectures-data.js',
  'src/phonetics/training.html',
  'src/phonetics/terms-trainer.html',
  'src/phonetics/training.js',
  'src/phonetics/training-data.js',
  'src/phonetics/training-logic.js',
  'src/phonetics/logic.js',
  'src/phonetics/logic.test.js',
  'public/assets/aistudio/________j_________1__9e240210.html',
];

const JS_FILES = [
  'server.js',
  'sw.js',
  'scripts/build.mjs',
  'src/phonetics/boot.js',
  'src/phonetics/app-shell.js',
  'src/phonetics/home.js',
  'src/phonetics/sky-data.js',
  'src/phonetics/sky-logic.js',
  'src/phonetics/lectures.js',
  'src/phonetics/lectures-data.js',
  'src/phonetics/training.js',
  'src/phonetics/training-data.js',
  'src/phonetics/training-logic.js',
  'src/phonetics/logic.js',
  'src/phonetics/logic.test.js',
];

function verifyProject() {
  for (const rel of REQUIRED_FILES) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) {
      throw new Error(`Missing required static asset: ${rel}`);
    }
  }

  for (const rel of JS_FILES) {
    execFileSync(process.execPath, ['--check', path.join(ROOT, rel)], { stdio: 'inherit' });
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  if (!manifest.id || manifest.id === './') {
    throw new Error('manifest.webmanifest must define a distinct repository-scoped id (not "./")');
  }
  if (manifest.start_url !== './' || manifest.scope !== './') {
    throw new Error('manifest.webmanifest start_url and scope must be "./" for GitHub Pages compatibility');
  }

  const indexHtml = fs.readFileSync(INDEX_PATH, 'utf8');
  if (!validateStudyHtml(indexHtml)) {
    throw new Error('index.html failed Service Worker integrity check');
  }
  if (!indexHtml.includes('data-theme="dark"')) {
    throw new Error('index.html must default to dark theme');
  }
  if (!indexHtml.includes('id="tb-home"') || !indexHtml.includes('id="tb-trn"')) {
    throw new Error('index.html must include Главная and Тренировка tab buttons');
  }
  if (!indexHtml.includes('./src/phonetics/boot.js')) {
    throw new Error('index.html must load ./src/phonetics/boot.js');
  }

  const lecturesHtml = fs.readFileSync(path.join(ROOT, 'src/phonetics/lectures.html'), 'utf8');
  if (!lecturesHtml.includes('id="lec-s0"') || !lecturesHtml.includes('id="lec-s15"')) {
    throw new Error('lectures.html must contain Baudouin intro (#lec-s0) through section 15 (#lec-s15)');
  }
}

verifyProject();
console.log('Verification passed.');
