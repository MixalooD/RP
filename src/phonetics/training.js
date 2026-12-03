/* ===== Вкладка «Тренировка»: интерактивная подготовка по тренировочной работе + эталонные ответы ===== */
import {
  TRAINING_STATIONS,
  T1_INTRO,
  T1_SUMMARY,
  T1_PHONEMES,
  T2_INTRO,
  T2_PAIRS,
  T3_ALLOPHONES,
  T4_TRIPLE,
  T5_SUMMARY,
  T5_REF_ROWS,
  T5_TRAIN_ITEMS,
  ALLOPHONE_TYPES,
  T6_WORDS,
  ESENIN_DATA,
  T7_PROCESS_OPTIONS,
  T7_ALTERNATIONS,
  T8_SYLLABLES,
  TRAINING_EXAM,
} from './training-data.js';
import {
  parseSyllableWord,
  evaluateSyllableBreaks,
  evaluatePhonemeItem,
  evaluatePairItem,
  evaluateHyperItem,
  evaluateAllophoneStrip,
  evaluateAlternationItem,
  computeTrainingReadiness,
} from './training-logic.js';

const STORAGE_KEY = 'phonetics-training-v1';

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function initTraining() {
  const root = document.getElementById('tab-trn');
  if (!root) return;

  const navEl = document.getElementById('trn-nav');
  const workEl = document.getElementById('trn-work');
  const refEl = document.getElementById('trn-ref');
  const readinessEl = document.getElementById('trn-readiness');
  const resetAllBtn = document.getElementById('trn-reset-all');
  const modeBtns = root.querySelectorAll('[data-trn-mode]');

  const stationIds = TRAINING_STATIONS.map(s => s.id);
  let mode = 'practice';
  let activeStation = 't1';
  const mastered = new Set();

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (Array.isArray(saved.mastered)) {
      saved.mastered.forEach(id => { if (stationIds.includes(id)) mastered.add(id); });
    }
    if (saved.activeStation && stationIds.includes(saved.activeStation)) {
      activeStation = saved.activeStation;
    }
  } catch {}

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        mastered: [...mastered],
        activeStation,
      }));
    } catch {}
  }

  function markMastered(id) {
    if (!mastered.has(id)) {
      mastered.add(id);
      saveState();
      renderNav();
      renderReadiness();
    }
  }

  function renderReadiness() {
    const st = computeTrainingReadiness(mastered, stationIds);
    readinessEl.textContent = `Готово ${st.done} из ${st.total} (${st.percent}%)`;
  }

  function renderNav() {
    navEl.innerHTML = TRAINING_STATIONS.map(s => {
      const done = mastered.has(s.id);
      const active = s.id === activeStation;
      return `<button type="button" class="trn-tab${done ? ' is-done' : ''}" data-station="${s.id}" aria-pressed="${active}">
        <span class="trn-dot" aria-hidden="true">${done ? '✓' : ''}</span>
        <span>${esc(s.short)}</span>
      </button>`;
    }).join('');
  }

  function setMode(nextMode) {
    mode = nextMode === 'answers' ? 'answers' : 'practice';
    modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.trnMode === mode)));
    navEl.hidden = mode === 'answers';
    workEl.hidden = mode === 'answers';
    refEl.hidden = mode !== 'answers';
    if (mode === 'answers' && !refEl.dataset.built) {
      renderReferenceAnswers();
      refEl.dataset.built = '1';
    }
  }

  /* ==================== Local interactive states ==================== */
  // T1 state
  let t1Idx = 0;
  const t1Answers = new Map();
  const t1Checked = new Set();

  // T2 state
  const t2Picks = new Map();
  let t2Checked = false;

  // T3 state
  const t3Picks = new Map();
  let t3Checked = false;

  // T4 state
  const t4Picks = new Map();
  const t4Checked = new Set();

  // T5 state
  const t5Picks = new Map();
  let t5Checked = false;

  // T6 state
  let t6WordKey = 'nevterpyozh';
  const t6Selections = {
    nevterpyozh: Array(T6_WORDS.nevterpyozh.sounds.length).fill(''),
    slovno: Array(T6_WORDS.slovno.sounds.length).fill(''),
  };
  const t6ActiveSound = { nevterpyozh: 0, slovno: 0 };
  const t6Checked = { nevterpyozh: false, slovno: false };

  // Esenin state
  let esShowPhonetic = false;
  const esMfshPicks = new Map();
  const esPfshPicks = new Map();
  let esLineChecked = false;
  const esListvaOpen = new Set();

  // T7 state
  const t7TypePicks = new Map();
  const t7ProcPicks = new Map();
  let t7Checked = false;

  // T8 state
  const t8Selected = new Map(); // wordKey -> Set of break indices
  let t8Checked = false;

  // Exam state
  let exIdx = 0;
  const exAnswered = new Map(); // qId -> { picked, right }
  let exPicked = null;
  let exChecked = false;

  /* ==================== Renderers per Station ==================== */

  function renderStation() {
    renderNav();
    renderReadiness();
    switch (activeStation) {
      case 't1': renderT1(); break;
      case 't2': renderT2(); break;
      case 't3': renderT3(); break;
      case 't4': renderT4(); break;
      case 't5': renderT5(); break;
      case 't6': renderT6(); break;
      case 'esenin': renderEsenin(); break;
      case 't7': renderT7(); break;
      case 't8': renderT8(); break;
      case 'exam': renderExam(); break;
      default: renderT1();
    }
  }

  /* --- 1. Состав фонем по МФШ и ПФШ --- */
  function renderT1() {
    const item = T1_PHONEMES[t1Idx];
    const cur = t1Answers.get(item.id) || { mfshCount: null, pfshCount: null, mfsh: '', pfsh: '' };
    const isChecked = t1Checked.has(item.id);
    const res = isChecked ? evaluatePhonemeItem(item, cur) : null;
    const solvedCount = T1_PHONEMES.filter(w => {
      if (!t1Checked.has(w.id)) return false;
      return evaluatePhonemeItem(w, t1Answers.get(w.id)).allRight;
    }).length;

    const wordTabs = T1_PHONEMES.map((w, idx) => {
      const done = t1Checked.has(w.id) && evaluatePhonemeItem(w, t1Answers.get(w.id)).allRight;
      return `<button type="button" class="trn-chip${done ? ' is-done' : ''}" data-t1-idx="${idx}" aria-pressed="${idx === t1Idx}">
        ${done ? '✓ ' : ''}${esc(w.word.split(' ')[0])}
      </button>`;
    }).join('');

    const countOpts = [4, 5, 6, 7];
    const renderCountBtns = (field, okFlag) => countOpts.map(n => {
      const sel = cur[field] === n;
      let cls = 'trn-num';
      if (isChecked) {
        if (n === (field === 'mfshCount' ? item.mfshCount : item.pfshCount)) cls += ' is-good';
        else if (sel && !okFlag) cls += ' is-bad';
      } else if (sel) cls += ' is-sel';
      return `<button type="button" class="${cls}" data-t1-field="${field}" data-val="${n}" aria-pressed="${sel}">${n}</button>`;
    }).join('');

    const renderFormBtns = (field, options, correctVal, okFlag) => options.map(opt => {
      const sel = cur[field] === opt;
      let cls = 'trn-opt ph';
      if (isChecked) {
        if (opt === correctVal) cls += ' is-good';
        else if (sel && !okFlag) cls += ' is-bad';
      } else if (sel) cls += ' is-sel';
      return `<button type="button" class="${cls}" data-t1-field="${field}" data-val="${esc(opt)}" aria-pressed="${sel}">${esc(opt)}</button>`;
    }).join('');

    workEl.innerHTML = `
      <article class="trn-card">
        <div class="trn-card-head">
          <div>
            <h2>1. Состав фонем по МФШ и ПФШ</h2>
            <p class="trn-hint">Определите число фонем и точную фонематическую запись в обеих школах. Выполнено верно: <strong>${solvedCount} из ${T1_PHONEMES.length}</strong>.</p>
          </div>
          <button type="button" class="mbtn" data-t1-reset>Сбросить слово</button>
        </div>

        <details class="trn-rule">
          <summary>Памятка по различию МФШ и ПФШ</summary>
          <p>${esc(T1_INTRO)}</p>
        </details>

        <div class="trn-chips">${wordTabs}</div>

        <div class="trn-prompt-box">
          <span class="trn-word">${esc(item.word)}</span>
          <span class="trn-ph ph">${esc(item.phonetic)}</span>
        </div>

        <div class="trn-two">
          <div class="trn-subbox">
            <h3>Московская ФШ (&lt;МФШ&gt;)</h3>
            <div class="trn-field-lbl">Сколько фонем в слове?</div>
            <div class="trn-nums">${renderCountBtns('mfshCount', res?.mfshCountOk)}</div>
            <div class="trn-field-lbl">Фонематическая запись:</div>
            <div class="trn-opts">${renderFormBtns('mfsh', item.mfshOptions, item.mfsh, res?.mfshFormOk)}</div>
          </div>

          <div class="trn-subbox">
            <h3>Петербургская / Ленинградская ФШ (/ПФШ/)</h3>
            <div class="trn-field-lbl">Сколько фонем в слове?</div>
            <div class="trn-nums">${renderCountBtns('pfshCount', res?.pfshCountOk)}</div>
            <div class="trn-field-lbl">Фонематическая запись:</div>
            <div class="trn-opts">${renderFormBtns('pfsh', item.pfshOptions, item.pfsh, res?.pfshFormOk)}</div>
          </div>
        </div>

        <div class="trn-actions">
          <button type="button" class="mbtn primary" data-t1-check>Проверить</button>
          <button type="button" class="mbtn" data-t1-next>${t1Idx < T1_PHONEMES.length - 1 ? 'Следующее слово →' : 'К первому слову'}</button>
        </div>

        ${isChecked ? `
          <div class="trn-fb ${res.allRight ? 'is-good' : 'is-bad'}">
            <strong>${res.allRight ? 'Верно!' : 'Проверьте выделенные пункты:'}</strong>
            <p><b>МФШ (${esc(item.mfsh)}):</b> ${esc(item.mfshExplain)}</p>
            <p><b>ПФШ (${esc(item.pfsh)}):</b> ${esc(item.pfshExplain)}</p>
          </div>
        ` : ''}
      </article>
    `;
  }

  /* --- 2. Фонемный статус по парам противопоставлений --- */
  function renderT2() {
    let okCount = 0;
    const rows = T2_PAIRS.map(p => {
      const picked = t2Picks.get(p.id);
      const evalRes = t2Checked ? evaluatePairItem(p, picked) : null;
      if (evalRes?.right) okCount++;
      const rowCls = t2Checked ? (evalRes.right ? 'is-good' : 'is-bad') : '';
      return `<div class="trn-row ${rowCls}">
        <div class="trn-row-main">
          <strong>${esc(p.pair)}</strong>
          <span class="ph trn-muted">${esc(p.diff)}</span>
          ${t2Checked ? `<div class="trn-row-exp">
            <span><b>ПФШ:</b> ${esc(p.pfsh)}</span>
            ${p.mfshDiverges ? `<span class="trn-tag-warn"><b>МФШ расходится:</b> ${esc(p.mfshNote)}</span>` : '<span class="trn-muted">В МФШ расхождения нет</span>'}
          </div>` : ''}
        </div>
        <div class="trn-seg">
          <button type="button" class="trn-seg-btn${picked === false ? ' is-sel' : ''}" data-t2-id="${p.id}" data-val="false" aria-pressed="${picked === false}">Совпадают</button>
          <button type="button" class="trn-seg-btn${picked === true ? ' is-sel' : ''}" data-t2-id="${p.id}" data-val="true" aria-pressed="${picked === true}">МФШ расходится</button>
        </div>
      </div>`;
    }).join('');

    workEl.innerHTML = `
      <article class="trn-card">
        <div class="trn-card-head">
          <div>
            <h2>2. Фонемный статус по парам противопоставлений</h2>
            <p class="trn-hint">Для каждой из 12 минимальных пар определите: совпадает ли вывод МФШ с ПФШ или школы расходятся (подсказка: обратите внимание на [ы], [г’], [к’]).</p>
          </div>
          <button type="button" class="mbtn" data-t2-reset>Сбросить</button>
        </div>

        <details class="trn-rule">
          <summary>Критерии ПФШ и МФШ</summary>
          <p>${esc(T2_INTRO)}</p>
        </details>

        <div class="trn-list">${rows}</div>

        <div class="trn-actions">
          <button type="button" class="mbtn primary" data-t2-check>Проверить все пары</button>
          ${t2Checked ? `<span class="trn-score">Верно: ${okCount} из ${T2_PAIRS.length}</span>` : ''}
        </div>
      </article>
    `;
  }

  /* --- 3. Примеры аллофонов --- */
  function renderT3() {
    const descChoices = T3_ALLOPHONES.map(a => a.desc);
    let okCount = 0;

    const rows = T3_ALLOPHONES.map(a => {
      const picked = t3Picks.get(a.id) || '';
      const ok = picked === a.desc;
      if (t3Checked && ok) okCount++;
      const rowCls = t3Checked ? (ok ? 'is-good' : 'is-bad') : '';
      const opts = `<option value="">— выберите характеристику —</option>` +
        descChoices.map(d => `<option value="${esc(d)}"${picked === d ? ' selected' : ''}>${esc(d)}</option>`).join('');
      return `<div class="trn-row ${rowCls}">
        <div class="trn-row-main">
          <div class="trn-allo-head">
            <span class="trn-badge-ph ph">${esc(a.symbol)}</span>
            <span class="trn-muted ph">${t3Checked ? esc(a.example) : esc(a.shortExample)}</span>
          </div>
          ${t3Checked && !ok ? `<div class="trn-row-exp"><b>Эталон:</b> ${esc(a.desc)}</div>` : ''}
        </div>
        <select class="trn-select" data-t3-id="${a.id}" aria-label="Характеристика аллофона ${esc(a.symbol)}">${opts}</select>
      </div>`;
    }).join('');

    workEl.innerHTML = `
      <article class="trn-card">
        <div class="trn-card-head">
          <div>
            <h2>3. Примеры аллофонов</h2>
            <p class="trn-hint">Сопоставьте каждый аллофон из работы с его точной фонетической характеристикой.</p>
          </div>
          <button type="button" class="mbtn" data-t3-reset>Сбросить</button>
        </div>
        <div class="trn-list">${rows}</div>
        <div class="trn-actions">
          <button type="button" class="mbtn primary" data-t3-check>Проверить аллофоны</button>
          ${t3Checked ? `<span class="trn-score">Верно: ${okCount} из ${T3_ALLOPHONES.length}</span>` : ''}
        </div>
      </article>
    `;
  }

  /* --- 4. Фонемный статус А–У–И (ПФШ) --- */
  function renderT4() {
    const blocks = T4_TRIPLE.quizItems.map((q, qi) => {
      const picked = t4Picks.get(q.id);
      const checked = t4Checked.has(q.id);
      const right = picked === q.correct;
      const opts = q.options.map((opt, idx) => {
        let cls = 'trn-opt';
        if (checked) {
          if (idx === q.correct) cls += ' is-good';
          else if (idx === picked && !right) cls += ' is-bad';
        } else if (idx === picked) cls += ' is-sel';
        return `<button type="button" class="${cls}" data-t4-q="${q.id}" data-idx="${idx}" aria-pressed="${idx === picked}">${esc(opt)}</button>`;
      }).join('');
      return `<div class="trn-subbox">
        <h3>Вопрос ${qi + 1}. ${esc(q.prompt)}</h3>
        <div class="trn-opts">${opts}</div>
        <div class="trn-actions">
          <button type="button" class="mbtn primary" data-t4-check="${q.id}" ${picked == null ? 'disabled' : ''}>Проверить</button>
        </div>
        ${checked ? `<div class="trn-fb ${right ? 'is-good' : 'is-bad'}"><strong>${right ? 'Верно!' : 'Неверно.'}</strong> ${esc(q.exp)}</div>` : ''}
      </div>`;
    }).join('');

    workEl.innerHTML = `
      <article class="trn-card">
        <div class="trn-card-head">
          <div>
            <h2>4. Фонемный статус А–У–И (ПФШ)</h2>
            <p class="trn-hint">Отработайте доказательство самостоятельности фонем /а/, /у/, /и/ через минимальную тройку.</p>
          </div>
          <button type="button" class="mbtn" data-t4-reset>Сбросить</button>
        </div>
        <div class="trn-stack">${blocks}</div>
        <div class="trn-note-box">
          <strong>Дополнительные тройки из работы:</strong> ${esc(T4_TRIPLE.extra.join('; '))}.
        </div>
      </article>
    `;
  }

  /* --- 5. Гиперфонемы --- */
  function renderT5() {
    let okCount = 0;
    const rows = T5_TRAIN_ITEMS.map(item => {
      const picked = t5Picks.get(item.id) || '';
      const evalRes = t5Checked ? evaluateHyperItem(item, picked) : null;
      if (evalRes?.right) okCount++;
      const rowCls = t5Checked ? (evalRes.right ? 'is-good' : 'is-bad') : '';
      const btns = item.options.map(opt => {
        const sel = picked === opt;
        let cls = 'trn-seg-btn ph';
        if (t5Checked) {
          if (opt === item.hyperAnswer) cls += ' is-good';
          else if (sel && !evalRes.right) cls += ' is-bad';
        } else if (sel) cls += ' is-sel';
        return `<button type="button" class="${cls}" data-t5-id="${item.id}" data-val="${esc(opt)}" aria-pressed="${sel}">${esc(opt)}</button>`;
      }).join('');
      return `<div class="trn-row is-col ${rowCls}">
        <div class="trn-row-main">
          <strong>${esc(item.word)}</strong>
          <span class="ph trn-muted">${esc(item.phonetic)}</span>
          ${t5Checked ? `<span class="ph trn-muted">→ ${esc(item.mfsh)}</span>` : ''}
        </div>
        <div class="trn-seg is-wrap">${btns}</div>
        ${t5Checked ? `<div class="trn-row-exp">${esc(item.argument)}</div>` : ''}
      </div>`;
    }).join('');

    workEl.innerHTML = `
      <article class="trn-card">
        <div class="trn-card-head">
          <div>
            <h2>5. Гиперфонемы</h2>
            <p class="trn-hint">Определите для каждого слова, есть ли в нём гиперфонема по МФШ и какая именно.</p>
          </div>
          <button type="button" class="mbtn" data-t5-reset>Сбросить</button>
        </div>
        <div class="trn-list">${rows}</div>
        <div class="trn-actions">
          <button type="button" class="mbtn primary" data-t5-check>Проверить гиперфонемы</button>
          ${t5Checked ? `<span class="trn-score">Верно: ${okCount} из ${T5_TRAIN_ITEMS.length}</span>` : ''}
        </div>
        ${t5Checked ? `<div class="trn-note-box"><strong>Итог по заданию:</strong> ${esc(T5_SUMMARY)}</div>` : ''}
      </article>
    `;
  }

  /* --- 6. Анализ аллофонов: «невтерпёж» и «Словно» --- */
  function renderT6() {
    const wordObj = T6_WORDS[t6WordKey];
    const sels = t6Selections[t6WordKey];
    const curIdx = t6ActiveSound[t6WordKey];
    const checked = t6Checked[t6WordKey];
    const evalRes = evaluateAllophoneStrip(wordObj.sounds, sels);

    const tiles = wordObj.sounds.map((s, idx) => {
      const picked = sels[idx];
      const shortLbl = ALLOPHONE_TYPES.find(t => t.id === picked)?.short || '—';
      let cls = 'trn-sound-tile';
      if (idx === curIdx) cls += ' is-active';
      if (checked) cls += evalRes.perSound[idx].ok ? ' is-good' : ' is-bad';
      else if (picked) cls += ' is-filled';
      return `<button type="button" class="${cls}" data-t6-idx="${idx}" aria-pressed="${idx === curIdx}">
        <span class="trn-sound-ph ph">${esc(s.sound)}</span>
        <span class="trn-sound-tag">${esc(shortLbl)}</span>
      </button>`;
    }).join('');

    const curSound = wordObj.sounds[curIdx];
    const typeBtns = ALLOPHONE_TYPES.map(t => {
      const sel = sels[curIdx] === t.id;
      return `<button type="button" class="trn-opt${sel ? ' is-sel' : ''}" data-t6-type="${esc(t.id)}" aria-pressed="${sel}">${esc(t.id)}</button>`;
    }).join('');

    const breakdownRows = checked ? wordObj.sounds.map((s, idx) => {
      const st = evalRes.perSound[idx];
      return `<tr class="${st.ok ? 'is-good' : 'is-bad'}">
        <td class="ph"><strong>${esc(s.sound)}</strong></td>
        <td>${esc(s.type)}${!st.ok && st.picked ? ` <span class="trn-wrong-pick">(ваш ответ: ${esc(st.picked)})</span>` : ''}</td>
        <td>${esc(s.reason)}</td>
      </tr>`;
    }).join('') : '';

    workEl.innerHTML = `
      <article class="trn-card">
        <div class="trn-card-head">
          <div>
            <h2>6. Анализ аллофонов: «невтерпёж» и «Словно»</h2>
            <p class="trn-hint">Нажимайте на каждый звук слова и выбирайте тип аллофона. После выбора фокус переходит к следующему звуку.</p>
          </div>
          <div class="trn-seg">
            <button type="button" class="trn-seg-btn${t6WordKey === 'nevterpyozh' ? ' is-sel' : ''}" data-t6-word="nevterpyozh">невтерпёж (9)</button>
            <button type="button" class="trn-seg-btn${t6WordKey === 'slovno' ? ' is-sel' : ''}" data-t6-word="slovno">Словно (6)</button>
          </div>
        </div>

        <div class="trn-prompt-box">
          <span class="trn-word">${esc(wordObj.word)}</span>
          <span class="trn-ph ph">${esc(wordObj.phonetic)}</span>
          <span class="trn-muted">${esc(wordObj.footnote)}</span>
        </div>

        <div class="trn-sound-strip" role="group" aria-label="Звуки слова">${tiles}</div>

        <div class="trn-subbox">
          <h3>Выбран звук <span class="ph">${esc(curSound.sound)}</span> (${curIdx + 1} из ${wordObj.sounds.length}): выберите тип аллофона</h3>
          <div class="trn-opts is-4">${typeBtns}</div>
          <div class="trn-tally">
            <span>Заполнено: <b>${evalRes.answered}/${evalRes.total}</b></span>
            <span>Основных: <b>${evalRes.counts['основной']}</b></span>
            <span>Комбинаторных: <b>${evalRes.counts['комбинаторный']}</b></span>
            <span>Позиционных: <b>${evalRes.counts['позиционный']}</b></span>
            <span>Позиц.-комб.: <b>${evalRes.counts['позиционно-комбинаторный']}</b></span>
          </div>
        </div>

        <div class="trn-actions">
          <button type="button" class="mbtn primary" data-t6-check>Проверить разбор</button>
          <button type="button" class="mbtn" data-t6-reset>Сбросить слово</button>
          ${checked ? `<span class="trn-score">Верно: ${evalRes.right} из ${evalRes.total}</span>` : ''}
        </div>

        ${checked ? `
          <div class="trn-note-box"><strong>Эталонный итог:</strong> ${esc(wordObj.summary)}</div>
          <div class="trn-table-wrap">
            <table class="trn-table">
              <thead><tr><th>Звук</th><th>Тип аллофона</th><th>Процесс / причина</th></tr></thead>
              <tbody>${breakdownRows}</tbody>
            </table>
          </div>
        ` : ''}
      </article>
    `;
  }

  /* --- Есенин: транскрипции и фонемы слова «листва» --- */
  function renderEsenin() {
    let okCount = 0;
    const soundRows = ESENIN_DATA.markedSounds.map(item => {
      const mPick = esMfshPicks.get(item.id) || '';
      const pPick = esPfshPicks.get(item.id) || '';
      const mOk = mPick === item.mfsh;
      const pOk = pPick === item.pfsh;
      if (esLineChecked && mOk && pOk) okCount++;
      const rowCls = esLineChecked ? (mOk && pOk ? 'is-good' : 'is-bad') : '';

      const mBtns = item.mfshOptions.map(opt => {
        let cls = 'trn-seg-btn ph';
        if (esLineChecked) {
          if (opt === item.mfsh) cls += ' is-good';
          else if (mPick === opt && !mOk) cls += ' is-bad';
        } else if (mPick === opt) cls += ' is-sel';
        return `<button type="button" class="${cls}" data-es-mfsh="${item.id}" data-val="${esc(opt)}">${esc(opt)}</button>`;
      }).join('');

      const pBtns = item.pfshOptions.map(opt => {
        let cls = 'trn-seg-btn ph';
        if (esLineChecked) {
          if (opt === item.pfsh) cls += ' is-good';
          else if (pPick === opt && !pOk) cls += ' is-bad';
        } else if (pPick === opt) cls += ' is-sel';
        return `<button type="button" class="${cls}" data-es-pfsh="${item.id}" data-val="${esc(opt)}">${esc(opt)}</button>`;
      }).join('');

      return `<div class="trn-row is-col ${rowCls}">
        <div class="trn-row-main">
          <strong class="ph">${esc(item.sound)}</strong>
          ${esLineChecked ? `<span class="trn-muted">Проверка МФШ: ${esc(item.mfshCheck)}</span>` : ''}
        </div>
        <div class="trn-es-picks">
          <div><span class="trn-mini-lbl">&lt;МФШ&gt;:</span> <span class="trn-seg">${mBtns}</span></div>
          <div><span class="trn-mini-lbl">/ПФШ/:</span> <span class="trn-seg">${pBtns}</span></div>
        </div>
      </div>`;
    }).join('');

    const listvaCards = ESENIN_DATA.listvaPhonemes.map(ph => {
      const open = esListvaOpen.has(ph.num);
      return `<div class="trn-flip${open ? ' is-open' : ''}">
        <button type="button" class="trn-flip-head" data-listva-num="${ph.num}" aria-expanded="${open}">
          <span class="trn-badge-ph ph">${ph.num}. ${esc(ph.symbol)}</span>
          <span class="trn-muted">${esc(ph.kind)}${ph.check ? ` · ${esc(ph.check)}` : ''}</span>
          <span class="trn-flip-act">${open ? 'Скрыть' : 'Проверить характеристику'}</span>
        </button>
        ${open ? `<div class="trn-flip-body">${esc(ph.full)}</div>` : ''}
      </div>`;
    }).join('');

    workEl.innerHTML = `
      <div class="trn-stack">
        <article class="trn-card">
          <div class="trn-card-head">
            <div>
              <h2>Есенин: фонетическая транскрипция четверостишия</h2>
              <p class="trn-hint">Попробуйте протранскрибировать строфу самостоятельно, затем откройте эталон и разбор 5 спорных мест.</p>
            </div>
            <button type="button" class="mbtn primary" data-es-toggle-ph>${esShowPhonetic ? 'Скрыть транскрипцию' : 'Показать эталон'}</button>
          </div>
          <blockquote class="trn-poem">${ESENIN_DATA.lines.map(l => esc(l)).join('<br>')}</blockquote>
          ${esShowPhonetic ? `
            <div class="trn-tr-box ph">${esc(ESENIN_DATA.phonetic)}</div>
            <ul class="trn-bullets">
              ${ESENIN_DATA.disputedNotes.map(n => `<li>${esc(n)}</li>`).join('')}
            </ul>
          ` : ''}
        </article>

        <article class="trn-card">
          <div class="trn-card-head">
            <div>
              <h2>Фонематическая транскрипция строки «${esc(ESENIN_DATA.markedLine)}»</h2>
              <p class="trn-hint">Выберите фонему/гиперфонему по МФШ и фонему по ПФШ для всех 10 ключевых позиций строки.</p>
            </div>
            <button type="button" class="mbtn" data-es-reset>Сбросить</button>
          </div>

          <div class="trn-list">${soundRows}</div>

          <div class="trn-actions">
            <button type="button" class="mbtn primary" data-es-check>Проверить строку</button>
            ${esLineChecked ? `<span class="trn-score">Верно: ${okCount} из ${ESENIN_DATA.markedSounds.length}</span>` : ''}
          </div>

          ${esLineChecked ? `
            <div class="trn-note-box">
              <p><b>МФШ:</b> <span class="ph">${esc(ESENIN_DATA.markedMfsh)}</span></p>
              <p><b>ПФШ:</b> <span class="ph">${esc(ESENIN_DATA.markedPfsh)}</span></p>
              <p>${esc(ESENIN_DATA.markedSummary)}</p>
            </div>
          ` : ''}
        </article>

        <article class="trn-card">
          <div class="trn-card-head">
            <div>
              <h2>${esc(ESENIN_DATA.listvaHeader)}</h2>
              <p class="trn-hint">${esc(ESENIN_DATA.listvaOrder)}</p>
            </div>
            <button type="button" class="mbtn" data-listva-all>${esListvaOpen.size === 6 ? 'Свернуть все' : 'Открыть все'}</button>
          </div>
          <div class="trn-stack">${listvaCards}</div>
        </article>
      </div>
    `;
  }

  /* --- 7. Живые и исторические чередования --- */
  function renderT7() {
    let okCount = 0;
    const rows = T7_ALTERNATIONS.map(item => {
      const tPick = t7TypePicks.get(item.id) || '';
      const pPick = t7ProcPicks.get(item.id) || '';
      const evalRes = t7Checked ? evaluateAlternationItem(item, tPick, pPick) : null;
      if (evalRes?.allRight) okCount++;
      const rowCls = t7Checked ? (evalRes.allRight ? 'is-good' : 'is-bad') : '';
      const opts = `<option value="">— выберите процесс —</option>` +
        T7_PROCESS_OPTIONS.map(opt => `<option value="${esc(opt)}"${pPick === opt ? ' selected' : ''}>${esc(opt)}</option>`).join('');

      return `<div class="trn-row is-col ${rowCls}">
        <div class="trn-row-main">
          <strong>${esc(item.forms)}</strong>
          <span class="trn-badge-ph ph">${esc(item.alt)}</span>
        </div>
        <div class="trn-alt-ctrls">
          <div class="trn-seg">
            <button type="button" class="trn-seg-btn${tPick === 'живое' ? ' is-sel' : ''}" data-t7-type="${item.id}" data-val="живое">Живое</button>
            <button type="button" class="trn-seg-btn${tPick === 'историческое' ? ' is-sel' : ''}" data-t7-type="${item.id}" data-val="историческое">Историческое</button>
          </div>
          <select class="trn-select" data-t7-proc="${item.id}" aria-label="Процесс для ${esc(item.forms)}">${opts}</select>
        </div>
        ${t7Checked && !evalRes.allRight ? `<div class="trn-row-exp"><b>Эталон:</b> ${esc(item.type)} — ${esc(item.process)}</div>` : ''}
      </div>`;
    }).join('');

    workEl.innerHTML = `
      <article class="trn-card">
        <div class="trn-card-head">
          <div>
            <h2>7. Живые и исторические чередования</h2>
            <p class="trn-hint">Для каждой пары из четверостишия определите тип чередования (живое / историческое) и точный процесс.</p>
          </div>
          <button type="button" class="mbtn" data-t7-reset>Сбросить</button>
        </div>
        <div class="trn-list">${rows}</div>
        <div class="trn-actions">
          <button type="button" class="mbtn primary" data-t7-check>Проверить чередования</button>
          ${t7Checked ? `<span class="trn-score">Верно: ${okCount} из ${T7_ALTERNATIONS.length}</span>` : ''}
        </div>
      </article>
    `;
  }

  /* --- 8. Слогоделение (теория восходящей звучности, Аванесов) --- */
  function renderT8() {
    let totalWords = 0;
    let rightWords = 0;

    const linesHtml = T8_SYLLABLES.lines.map((line, li) => {
      const wordsHtml = line.map((hyph, wi) => {
        totalWords++;
        const wKey = `${li}-${wi}`;
        const parsed = parseSyllableWord(hyph);
        const selSet = t8Selected.get(wKey) || new Set();
        const evalRes = t8Checked ? evaluateSyllableBreaks(hyph, selSet) : null;
        if (evalRes?.allRight) rightWords++;

        const missingSet = new Set(evalRes?.missingBreaks || []);
        const extraSet = new Set(evalRes?.extraBreaks || []);
        const goodSet = new Set(evalRes?.correctBreaks || []);

        let inner = '';
        parsed.chars.forEach((ch, ci) => {
          inner += `<span class="syl-ch">${esc(ch)}</span>`;
          if (ci < parsed.chars.length - 1) {
            const nextCh = parsed.chars[ci + 1];
            // Do not allow splitting immediately adjacent to clitic underscore
            if (ch !== '_' && nextCh !== '_') {
              const active = selSet.has(ci);
              let sCls = 'syl-slot';
              if (t8Checked) {
                if (goodSet.has(ci)) sCls += ' is-good';
                else if (extraSet.has(ci)) sCls += ' is-bad';
                else if (missingSet.has(ci)) sCls += ' is-miss';
              } else if (active) {
                sCls += ' is-on';
              }
              const sym = (active || (t8Checked && missingSet.has(ci))) ? '-' : '';
              inner += `<button type="button" class="${sCls}" data-syl-word="${wKey}" data-syl-idx="${ci}" aria-pressed="${active}" aria-label="Граница слога после «${esc(ch)}»">${sym}</button>`;
            }
          }
        });

        const wCls = t8Checked ? (evalRes.allRight ? ' is-good' : ' is-bad') : '';
        return `<div class="syl-word${wCls}">${inner}</div>`;
      }).join('');

      return `<div class="syl-line"><span class="syl-lnum">${li + 1}</span><div class="syl-words">${wordsHtml}</div></div>`;
    }).join('');

    workEl.innerHTML = `
      <article class="trn-card">
        <div class="trn-card-head">
          <div>
            <h2>8. Слогоделение (теория восходящей звучности, Аванесов)</h2>
            <p class="trn-hint">Нажимайте между буквами, чтобы расставить дефисы границ слогов в четверостишии С. Есенина.</p>
          </div>
          <button type="button" class="mbtn" data-t8-reset>Очистить границы</button>
        </div>

        <details class="trn-rule">
          <summary>Правило теории восходящей звучности (4 &gt; 3 &gt; 2 &gt; 1)</summary>
          <p>${esc(T8_SYLLABLES.rule)}</p>
        </details>

        <div class="syl-board">${linesHtml}</div>

        <div class="trn-actions">
          <button type="button" class="mbtn primary" data-t8-check>Проверить слогоделение</button>
          ${t8Checked ? `<span class="trn-score">Верно слов: ${rightWords} из ${totalWords}</span>` : ''}
        </div>

        ${t8Checked ? `
          <div class="trn-note-box">
            <strong>Пояснение к «сло-вно» и «лё-гка»:</strong> ${esc(T8_SYLLABLES.note)}
          </div>
        ` : ''}
      </article>
    `;
  }

  /* --- Блиц-контрольная (16 вопросов по всей работе) --- */
  function renderExam() {
    const q = TRAINING_EXAM[exIdx];
    const doneRight = [...exAnswered.values()].filter(v => v.right).length;
    const opts = q.options.map((opt, idx) => {
      let cls = 'trn-opt';
      if (exChecked) {
        if (idx === q.correct) cls += ' is-good';
        else if (idx === exPicked && exPicked !== q.correct) cls += ' is-bad';
      } else if (idx === exPicked) cls += ' is-sel';
      return `<button type="button" class="${cls}" data-ex-opt="${idx}" ${exChecked ? 'disabled' : ''}>
        <span class="trn-opt-num">${idx + 1}.</span><span>${esc(opt)}</span>
      </button>`;
    }).join('');

    workEl.innerHTML = `
      <article class="trn-card">
        <div class="trn-card-head">
          <div>
            <h2>Блиц-контрольная по всей работе</h2>
            <p class="trn-hint">Вопрос <strong>${exIdx + 1} из ${TRAINING_EXAM.length}</strong> · Тема: ${esc(q.topic)} · Верно: <strong>${doneRight} из ${exAnswered.size}</strong></p>
          </div>
          <button type="button" class="mbtn" data-ex-reset>Начать заново</button>
        </div>

        <h3 class="trn-ex-q">${esc(q.q)}</h3>
        <div class="trn-opts">${opts}</div>

        ${exChecked ? `<div class="trn-fb ${exPicked === q.correct ? 'is-good' : 'is-bad'}">
          <strong>${exPicked === q.correct ? 'Верно!' : 'Неверно.'}</strong> ${esc(q.exp)}
        </div>` : ''}

        <div class="trn-actions">
          <button type="button" class="mbtn" data-ex-prev ${exIdx === 0 ? 'disabled' : ''}>← Назад</button>
          ${!exChecked
            ? `<button type="button" class="mbtn primary" data-ex-check ${exPicked === null ? 'disabled' : ''}>Проверить</button>`
            : `<button type="button" class="mbtn primary" data-ex-next>${exIdx < TRAINING_EXAM.length - 1 ? 'Следующий вопрос →' : 'Пройти заново'}</button>`}
        </div>
      </article>
    `;
  }

  /* ==================== Полный режим «Эталонные ответы» (100% по PDF) ==================== */
  function renderReferenceAnswers() {
    refEl.innerHTML = `
      <div class="trn-stack">
        <article class="trn-card">
          <h2>1. Состав фонем по МФШ и ПФШ</h2>
          <p class="trn-ref-p">${esc(T1_INTRO)}</p>
          <div class="trn-table-wrap">
            <table class="trn-table">
              <thead>
                <tr><th>Словоформа</th><th>Фонетическая</th><th>&lt;МФШ&gt;</th><th>/ПФШ/</th><th>МФШ: какие фонемы, сколько</th><th>ПФШ: какие аллофоны</th></tr>
              </thead>
              <tbody>
                ${T1_PHONEMES.map(w => `<tr>
                  <td><strong>${esc(w.word)}</strong></td>
                  <td class="ph">${esc(w.phonetic)}</td>
                  <td class="ph">${esc(w.mfsh)}</td>
                  <td class="ph">${esc(w.pfsh)}</td>
                  <td>${esc(w.mfshExplain)}</td>
                  <td>${esc(w.pfshExplain)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
          <p class="trn-ref-p">${esc(T1_SUMMARY)}</p>
        </article>

        <article class="trn-card">
          <h2>2. Фонемный статус по парам противопоставлений</h2>
          <p class="trn-ref-p">${esc(T2_INTRO)}</p>
          <div class="trn-table-wrap">
            <table class="trn-table">
              <thead><tr><th>Пара</th><th>Различие</th><th>Что доказывает (ПФШ)</th><th>В МФШ</th></tr></thead>
              <tbody>
                ${T2_PAIRS.map(p => `<tr>
                  <td><strong>${esc(p.pair)}</strong></td>
                  <td class="ph">${esc(p.diff)}</td>
                  <td>${esc(p.pfsh)}</td>
                  <td>${esc(p.mfshNote || '—')}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </article>

        <article class="trn-card">
          <h2>3. Примеры аллофонов</h2>
          <div class="trn-table-wrap">
            <table class="trn-table">
              <thead><tr><th>Аллофон</th><th>Словоформа</th><th>Что это</th></tr></thead>
              <tbody>
                ${T3_ALLOPHONES.map(a => `<tr>
                  <td class="ph"><strong>${esc(a.symbol)}</strong></td>
                  <td class="ph">${esc(a.example)}</td>
                  <td>${esc(a.desc)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </article>

        <article class="trn-card">
          <h2>4. Фонемный статус А–У–И (ПФШ)</h2>
          <p class="trn-ref-p">${esc(T4_TRIPLE.explanation)}</p>
        </article>

        <article class="trn-card">
          <h2>5. Гиперфонемы</h2>
          <p class="trn-ref-p"><strong>${esc(T5_SUMMARY)}</strong></p>
          <div class="trn-table-wrap">
            <table class="trn-table">
              <thead><tr><th>Словоформа</th><th>Фонетическая</th><th>&lt;МФШ&gt;</th><th>Аргумент</th></tr></thead>
              <tbody>
                ${T5_REF_ROWS.map(r => `<tr>
                  <td><strong>${esc(r.word)}</strong></td>
                  <td class="ph">${esc(r.phonetic)}</td>
                  <td class="ph">${esc(r.mfsh)}</td>
                  <td>${esc(r.argument)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </article>

        <article class="trn-card">
          <h2>6. Анализ аллофонов: невтерпёж</h2>
          <p class="trn-ref-p">Фонетическая запись: <strong class="ph">${esc(T6_WORDS.nevterpyozh.phonetic)}</strong>. ${esc(T6_WORDS.nevterpyozh.summary)}</p>
          <div class="trn-table-wrap">
            <table class="trn-table">
              <thead><tr><th>Звук</th><th>Тип аллофона</th><th>Процесс / причина</th></tr></thead>
              <tbody>
                ${T6_WORDS.nevterpyozh.sounds.map(s => `<tr>
                  <td class="ph"><strong>${esc(s.sound)}</strong></td>
                  <td>${esc(s.type)}</td>
                  <td>${esc(s.reason)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
          <p class="trn-ref-p">${esc(T6_WORDS.nevterpyozh.footnote)}</p>
        </article>

        <article class="trn-card">
          <h2>Есенин: транскрипции, «Словно» и фонемы слова «листва»</h2>
          <blockquote class="trn-poem">${ESENIN_DATA.lines.map(l => esc(l)).join('<br>')}</blockquote>
          <h3>Фонетическая транскрипция четверостишия</h3>
          <div class="trn-tr-box ph">${esc(ESENIN_DATA.phonetic)}</div>
          <ul class="trn-bullets">${ESENIN_DATA.disputedNotes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>

          <h3>Фонематическая транскрипция отмеченной строки («${esc(ESENIN_DATA.markedLine)}»)</h3>
          <p class="trn-ref-p"><b>МФШ:</b> <span class="ph">${esc(ESENIN_DATA.markedMfsh)}</span><br><b>ПФШ:</b> <span class="ph">${esc(ESENIN_DATA.markedPfsh)}</span></p>
          <div class="trn-table-wrap">
            <table class="trn-table">
              <thead><tr><th>Звук</th><th>&lt;МФШ&gt; и проверка</th><th>/ПФШ/</th></tr></thead>
              <tbody>
                ${ESENIN_DATA.markedSounds.map(s => `<tr>
                  <td class="ph"><strong>${esc(s.sound)}</strong></td>
                  <td>${esc(s.mfshCheck)}</td>
                  <td class="ph">${esc(s.pfsh)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
          <p class="trn-ref-p">${esc(ESENIN_DATA.markedSummary)}</p>

          <h3>Типы аллофонов в слове «Словно» <span class="ph">${esc(T6_WORDS.slovno.phonetic)}</span></h3>
          <div class="trn-table-wrap">
            <table class="trn-table">
              <thead><tr><th>Звук</th><th>Тип</th><th>Процесс</th></tr></thead>
              <tbody>
                ${T6_WORDS.slovno.sounds.map(s => `<tr>
                  <td class="ph"><strong>${esc(s.sound)}</strong></td>
                  <td>${esc(s.type)}</td>
                  <td>${esc(s.reason)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>

          <h3>${esc(ESENIN_DATA.listvaHeader)}</h3>
          <p class="trn-ref-p">${esc(ESENIN_DATA.listvaOrder)}</p>
          <ol class="trn-ol">
            ${ESENIN_DATA.listvaPhonemes.map(ph => `<li><strong class="ph">${esc(ph.symbol)}</strong>${ph.check ? ` (${esc(ph.check)})` : ''} — ${esc(ph.full)}</li>`).join('')}
          </ol>
        </article>

        <article class="trn-card">
          <h2>7. Живые и исторические чередования</h2>
          <div class="trn-table-wrap">
            <table class="trn-table">
              <thead><tr><th>Словоформа</th><th>Чередование</th><th>Тип</th><th>Процесс</th></tr></thead>
              <tbody>
                ${T7_ALTERNATIONS.map(a => `<tr>
                  <td><strong>${esc(a.forms)}</strong></td>
                  <td class="ph">${esc(a.alt)}</td>
                  <td>${esc(a.type)}</td>
                  <td>${esc(a.process)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </article>

        <article class="trn-card">
          <h2>8. Слогоделение (теория восходящей звучности, Аванесов)</h2>
          <p class="trn-ref-p">${esc(T8_SYLLABLES.rule)}</p>
          <ul class="trn-bullets">
            ${T8_SYLLABLES.lines.map(line => `<li class="ph">${esc(line.join(' · '))}</li>`).join('')}
          </ul>
          <p class="trn-ref-p">${esc(T8_SYLLABLES.note)}</p>
        </article>
      </div>
    `;
  }

  /* ==================== Event Delegation ==================== */
  modeBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.trnMode)));

  navEl.addEventListener('click', e => {
    const btn = e.target.closest('[data-station]');
    if (!btn) return;
    activeStation = btn.dataset.station;
    saveState();
    renderStation();
  });

  resetAllBtn.addEventListener('click', () => {
    mastered.clear();
    t1Answers.clear(); t1Checked.clear();
    t2Picks.clear(); t2Checked = false;
    t3Picks.clear(); t3Checked = false;
    t4Picks.clear(); t4Checked.clear();
    t5Picks.clear(); t5Checked = false;
    t6Selections.nevterpyozh.fill(''); t6Selections.slovno.fill('');
    t6Checked.nevterpyozh = false; t6Checked.slovno = false;
    esMfshPicks.clear(); esPfshPicks.clear(); esLineChecked = false; esListvaOpen.clear();
    t7TypePicks.clear(); t7ProcPicks.clear(); t7Checked = false;
    t8Selected.clear(); t8Checked = false;
    exAnswered.clear(); exIdx = 0; exPicked = null; exChecked = false;
    saveState();
    renderStation();
  });

  workEl.addEventListener('click', e => {
    const t = e.target;

    // --- T1 ---
    const t1Tab = t.closest('[data-t1-idx]');
    if (t1Tab) { t1Idx = Number(t1Tab.dataset.t1Idx); renderT1(); return; }

    const t1Field = t.closest('[data-t1-field]');
    if (t1Field) {
      const item = T1_PHONEMES[t1Idx];
      const cur = t1Answers.get(item.id) || { mfshCount: null, pfshCount: null, mfsh: '', pfsh: '' };
      const f = t1Field.dataset.t1Field;
      cur[f] = f.endsWith('Count') ? Number(t1Field.dataset.val) : t1Field.dataset.val;
      t1Answers.set(item.id, cur);
      t1Checked.delete(item.id);
      renderT1();
      return;
    }
    if (t.closest('[data-t1-check]')) {
      const item = T1_PHONEMES[t1Idx];
      t1Checked.add(item.id);
      const allDone = T1_PHONEMES.every(w => t1Checked.has(w.id) && evaluatePhonemeItem(w, t1Answers.get(w.id)).allRight);
      if (allDone) markMastered('t1');
      renderT1();
      return;
    }
    if (t.closest('[data-t1-next]')) {
      t1Idx = (t1Idx + 1) % T1_PHONEMES.length;
      renderT1();
      return;
    }
    if (t.closest('[data-t1-reset]')) {
      const item = T1_PHONEMES[t1Idx];
      t1Answers.delete(item.id);
      t1Checked.delete(item.id);
      renderT1();
      return;
    }

    // --- T2 ---
    const t2Btn = t.closest('[data-t2-id]');
    if (t2Btn) {
      t2Picks.set(t2Btn.dataset.t2Id, t2Btn.dataset.val === 'true');
      t2Checked = false;
      renderT2();
      return;
    }
    if (t.closest('[data-t2-check]')) {
      t2Checked = true;
      if (T2_PAIRS.every(p => evaluatePairItem(p, t2Picks.get(p.id)).right)) markMastered('t2');
      renderT2();
      return;
    }
    if (t.closest('[data-t2-reset]')) {
      t2Picks.clear(); t2Checked = false; renderT2(); return;
    }

    // --- T3 ---
    if (t.closest('[data-t3-check]')) {
      t3Checked = true;
      if (T3_ALLOPHONES.every(a => t3Picks.get(a.id) === a.desc)) markMastered('t3');
      renderT3();
      return;
    }
    if (t.closest('[data-t3-reset]')) {
      t3Picks.clear(); t3Checked = false; renderT3(); return;
    }

    // --- T4 ---
    const t4Opt = t.closest('[data-t4-q]');
    if (t4Opt) {
      t4Picks.set(t4Opt.dataset.t4Q, Number(t4Opt.dataset.idx));
      t4Checked.delete(t4Opt.dataset.t4Q);
      renderT4();
      return;
    }
    const t4Check = t.closest('[data-t4-check]');
    if (t4Check) {
      t4Checked.add(t4Check.dataset.t4Check);
      if (T4_TRIPLE.quizItems.every(q => t4Checked.has(q.id) && t4Picks.get(q.id) === q.correct)) {
        markMastered('t4');
      }
      renderT4();
      return;
    }
    if (t.closest('[data-t4-reset]')) {
      t4Picks.clear(); t4Checked.clear(); renderT4(); return;
    }

    // --- T5 ---
    const t5Btn = t.closest('[data-t5-id]');
    if (t5Btn) {
      t5Picks.set(t5Btn.dataset.t5Id, t5Btn.dataset.val);
      t5Checked = false;
      renderT5();
      return;
    }
    if (t.closest('[data-t5-check]')) {
      t5Checked = true;
      if (T5_TRAIN_ITEMS.every(it => evaluateHyperItem(it, t5Picks.get(it.id)).right)) markMastered('t5');
      renderT5();
      return;
    }
    if (t.closest('[data-t5-reset]')) {
      t5Picks.clear(); t5Checked = false; renderT5(); return;
    }

    // --- T6 ---
    const t6WordBtn = t.closest('[data-t6-word]');
    if (t6WordBtn) {
      t6WordKey = t6WordBtn.dataset.t6Word;
      renderT6();
      return;
    }
    const t6Tile = t.closest('[data-t6-idx]');
    if (t6Tile) {
      t6ActiveSound[t6WordKey] = Number(t6Tile.dataset.t6Idx);
      renderT6();
      return;
    }
    const t6Type = t.closest('[data-t6-type]');
    if (t6Type) {
      const sels = t6Selections[t6WordKey];
      const cur = t6ActiveSound[t6WordKey];
      sels[cur] = t6Type.dataset.t6Type;
      t6Checked[t6WordKey] = false;
      // Advance to next unfilled or next sound for fast flow
      const nextEmpty = sels.findIndex((v, i) => i > cur && !v);
      if (nextEmpty !== -1) t6ActiveSound[t6WordKey] = nextEmpty;
      else if (cur < sels.length - 1) t6ActiveSound[t6WordKey] = cur + 1;
      renderT6();
      return;
    }
    if (t.closest('[data-t6-check]')) {
      t6Checked[t6WordKey] = true;
      const okNev = t6Checked.nevterpyozh && evaluateAllophoneStrip(T6_WORDS.nevterpyozh.sounds, t6Selections.nevterpyozh).allRight;
      const okSlo = t6Checked.slovno && evaluateAllophoneStrip(T6_WORDS.slovno.sounds, t6Selections.slovno).allRight;
      if (okNev && okSlo) markMastered('t6');
      renderT6();
      return;
    }
    if (t.closest('[data-t6-reset]')) {
      t6Selections[t6WordKey].fill('');
      t6ActiveSound[t6WordKey] = 0;
      t6Checked[t6WordKey] = false;
      renderT6();
      return;
    }

    // --- Esenin ---
    if (t.closest('[data-es-toggle-ph]')) {
      esShowPhonetic = !esShowPhonetic;
      renderEsenin();
      return;
    }
    const esM = t.closest('[data-es-mfsh]');
    if (esM) {
      esMfshPicks.set(esM.dataset.esMfsh, esM.dataset.val);
      esLineChecked = false;
      renderEsenin();
      return;
    }
    const esP = t.closest('[data-es-pfsh]');
    if (esP) {
      esPfshPicks.set(esP.dataset.esPfsh, esP.dataset.val);
      esLineChecked = false;
      renderEsenin();
      return;
    }
    if (t.closest('[data-es-check]')) {
      esLineChecked = true;
      const allOk = ESENIN_DATA.markedSounds.every(s => esMfshPicks.get(s.id) === s.mfsh && esPfshPicks.get(s.id) === s.pfsh);
      if (allOk) markMastered('esenin');
      renderEsenin();
      return;
    }
    if (t.closest('[data-es-reset]')) {
      esMfshPicks.clear(); esPfshPicks.clear(); esLineChecked = false; renderEsenin(); return;
    }
    const lvBtn = t.closest('[data-listva-num]');
    if (lvBtn) {
      const n = Number(lvBtn.dataset.listvaNum);
      if (esListvaOpen.has(n)) esListvaOpen.delete(n);
      else esListvaOpen.add(n);
      renderEsenin();
      return;
    }
    if (t.closest('[data-listva-all]')) {
      if (esListvaOpen.size === ESENIN_DATA.listvaPhonemes.length) esListvaOpen.clear();
      else ESENIN_DATA.listvaPhonemes.forEach(p => esListvaOpen.add(p.num));
      renderEsenin();
      return;
    }

    // --- T7 ---
    const t7T = t.closest('[data-t7-type]');
    if (t7T) {
      t7TypePicks.set(t7T.dataset.t7Type, t7T.dataset.val);
      t7Checked = false;
      renderT7();
      return;
    }
    if (t.closest('[data-t7-check]')) {
      t7Checked = true;
      const allOk = T7_ALTERNATIONS.every(it => evaluateAlternationItem(it, t7TypePicks.get(it.id), t7ProcPicks.get(it.id)).allRight);
      if (allOk) markMastered('t7');
      renderT7();
      return;
    }
    if (t.closest('[data-t7-reset]')) {
      t7TypePicks.clear(); t7ProcPicks.clear(); t7Checked = false; renderT7(); return;
    }

    // --- T8 ---
    const sylBtn = t.closest('[data-syl-word]');
    if (sylBtn) {
      const wKey = sylBtn.dataset.sylWord;
      const idx = Number(sylBtn.dataset.sylIdx);
      const set = t8Selected.get(wKey) || new Set();
      if (set.has(idx)) set.delete(idx);
      else set.add(idx);
      t8Selected.set(wKey, set);
      t8Checked = false;
      renderT8();
      return;
    }
    if (t.closest('[data-t8-check]')) {
      t8Checked = true;
      let allOk = true;
      T8_SYLLABLES.lines.forEach((line, li) => {
        line.forEach((hyph, wi) => {
          if (!evaluateSyllableBreaks(hyph, t8Selected.get(`${li}-${wi}`)).allRight) allOk = false;
        });
      });
      if (allOk) markMastered('t8');
      renderT8();
      return;
    }
    if (t.closest('[data-t8-reset]')) {
      t8Selected.clear(); t8Checked = false; renderT8(); return;
    }

    // --- Exam ---
    const exOpt = t.closest('[data-ex-opt]');
    if (exOpt && !exChecked) {
      exPicked = Number(exOpt.dataset.exOpt);
      renderExam();
      return;
    }
    if (t.closest('[data-ex-check]') && exPicked !== null) {
      const q = TRAINING_EXAM[exIdx];
      exChecked = true;
      exAnswered.set(q.id, { picked: exPicked, right: exPicked === q.correct });
      const allDone = exAnswered.size === TRAINING_EXAM.length;
      const rightCount = [...exAnswered.values()].filter(v => v.right).length;
      if (allDone && rightCount >= 13) markMastered('exam');
      renderExam();
      return;
    }
    if (t.closest('[data-ex-next]')) {
      if (exIdx < TRAINING_EXAM.length - 1) {
        exIdx++;
        const prev = exAnswered.get(TRAINING_EXAM[exIdx].id);
        exPicked = prev ? prev.picked : null;
        exChecked = Boolean(prev);
      } else {
        exIdx = 0; exAnswered.clear(); exPicked = null; exChecked = false;
      }
      renderExam();
      return;
    }
    if (t.closest('[data-ex-prev]') && exIdx > 0) {
      exIdx--;
      const prev = exAnswered.get(TRAINING_EXAM[exIdx].id);
      exPicked = prev ? prev.picked : null;
      exChecked = Boolean(prev);
      renderExam();
      return;
    }
    if (t.closest('[data-ex-reset]')) {
      exIdx = 0; exAnswered.clear(); exPicked = null; exChecked = false; renderExam(); return;
    }
  });

  workEl.addEventListener('change', e => {
    const t3Sel = e.target.closest('[data-t3-id]');
    if (t3Sel) {
      t3Picks.set(t3Sel.dataset.t3Id, t3Sel.value);
      t3Checked = false;
      return;
    }
    const t7Sel = e.target.closest('[data-t7-proc]');
    if (t7Sel) {
      t7ProcPicks.set(t7Sel.dataset.t7Proc, t7Sel.value);
      t7Checked = false;
    }
  });

  /* --- Deep-link from Constellation Star Map --- */
  window.addEventListener('phonetics:open-training', e => {
    const station = e.detail?.station;
    if (station && stationIds.includes(station)) {
      activeStation = station;
      saveState();
      setMode('practice');
      renderStation();
    }
  });

  setMode('practice');
  renderStation();
}
