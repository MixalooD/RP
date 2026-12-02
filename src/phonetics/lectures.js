/* ===== Вкладка «Лекции»: фильтр разделов и тесты для самопроверки ===== */
export function initLectures(QUESTIONS) {
  const root = document.getElementById('tab-lec');
  if (!root || !Array.isArray(QUESTIONS)) return;

  const filterBar = document.getElementById('lec-filter');
  const toc = document.getElementById('lec-toc');
  const parts = root.querySelectorAll('[data-lec-part]');
  const gotoMfsh = document.getElementById('lec-goto-mfsh');

  function setPart(part) {
    filterBar.querySelectorAll('[data-part]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.part === part));
    });
    parts.forEach(el => {
      el.hidden = part !== 'all' && el.dataset.lecPart !== part;
    });
    if (toc) toc.hidden = part !== 'all';
    try { localStorage.setItem('lec-part', part); } catch {}
  }

  filterBar.addEventListener('click', e => {
    const btn = e.target.closest('[data-part]');
    if (!btn) return;
    setPart(btn.dataset.part);
  });

  if (gotoMfsh) {
    gotoMfsh.addEventListener('click', () => {
      const tb = document.getElementById('tb-mfsh');
      if (tb) tb.click();
    });
  }

  let savedPart = 'all';
  try { savedPart = localStorage.getItem('lec-part') || 'all'; } catch {}
  if (!['all', 'p1', 'p2', 'p3', 'p4', 'quiz'].includes(savedPart)) savedPart = 'all';
  setPart(savedPart);

  /* --- Интерактивный тест по лекциям --- */
  const qModes = document.getElementById('lec-qmodes');
  const qScore = document.getElementById('lec-qscore');
  const qBox = document.getElementById('lec-quiz');

  let qMode = 'all';
  let qIdx = 0;
  let picked = null;
  let checked = false;
  let scoreOk = 0;
  let scoreTotal = 0;
  const answered = new Map();

  function list() {
    return qMode === 'all' ? QUESTIONS : QUESTIONS.filter(x => x.part === qMode);
  }

  function updateScore() {
    qScore.textContent = `${scoreOk} из ${scoreTotal}`;
  }

  function renderQuiz() {
    const items = list();
    if (!items.length) return;
    if (qIdx >= items.length) qIdx = 0;
    const item = items[qIdx];
    const prev = answered.get(item.id);
    if (prev && !checked) {
      picked = prev.picked;
      checked = true;
    }

    const optsHtml = item.options.map((text, idx) => {
      let cls = 'lec-qopt';
      if (checked) {
        if (idx === item.correct) cls += ' good';
        else if (idx === picked) cls += ' bad';
      } else if (idx === picked) {
        cls += ' sel';
      }
      return `<button type="button" class="${cls}" data-opt="${idx}" aria-pressed="${picked === idx}" ${checked ? 'disabled' : ''}>
        <span class="lec-qnum">${idx + 1}.</span>
        <span>${text}</span>
      </button>`;
    }).join('');

    let feedbackHtml = '';
    if (checked) {
      const isRight = picked === item.correct;
      feedbackHtml = `<div class="lec-qfb ${isRight ? 'good' : 'bad'}">
        <strong>${isRight ? 'Верно.' : 'Неверно.'}</strong> ${item.exp}
      </div>`;
    }

    const isLast = qIdx === items.length - 1;
    qBox.innerHTML = `
      <div class="lec-qmeta">
        <span>${item.partLabel}</span>
        <span aria-hidden="true">·</span>
        <span>Вопрос ${qIdx + 1} из ${items.length}</span>
      </div>
      <p class="lec-qq">${item.q}</p>
      <div class="lec-qopts" role="group" aria-label="Варианты ответа">${optsHtml}</div>
      ${feedbackHtml}
      <div class="sn-qbtns">
        ${!checked
          ? `<button type="button" class="mbtn" id="lec-qcheck" ${picked === null ? 'disabled' : ''}>Проверить ответ</button>`
          : `<button type="button" class="mbtn" id="lec-qnext">${isLast ? 'Начать заново' : 'Следующий вопрос'}</button>`}
        <button type="button" class="mbtn ghost" id="lec-qprev" ${qIdx === 0 ? 'disabled' : ''}>Предыдущий</button>
        <button type="button" class="mbtn ghost" id="lec-qreset">Сбросить счёт</button>
      </div>`;
  }

  qBox.addEventListener('click', e => {
    const opt = e.target.closest('[data-opt]');
    if (opt && !opt.disabled) {
      picked = Number(opt.dataset.opt);
      renderQuiz();
      const btn = qBox.querySelector(`[data-opt="${picked}"]`);
      if (btn) btn.focus();
      return;
    }

    const id = e.target.id;
    const items = list();
    const item = items[qIdx];

    if (id === 'lec-qcheck' && picked !== null && !checked) {
      checked = true;
      const right = picked === item.correct;
      if (!answered.has(item.id)) {
        scoreTotal++;
        if (right) scoreOk++;
        answered.set(item.id, { picked, right });
        updateScore();
      }
      renderQuiz();
      document.getElementById('lec-qnext')?.focus();
    } else if (id === 'lec-qnext') {
      if (qIdx < items.length - 1) {
        qIdx++;
        const nextItem = items[qIdx];
        const prev = answered.get(nextItem.id);
        picked = prev ? prev.picked : null;
        checked = Boolean(prev);
      } else {
        // Restart current filtered topic cleanly
        items.forEach(it => answered.delete(it.id));
        qIdx = 0;
        picked = null;
        checked = false;
      }
      renderQuiz();
    } else if (id === 'lec-qprev' && qIdx > 0) {
      qIdx--;
      const prevItem = items[qIdx];
      const prev = answered.get(prevItem.id);
      picked = prev ? prev.picked : null;
      checked = Boolean(prev);
      renderQuiz();
    } else if (id === 'lec-qreset') {
      answered.clear();
      scoreOk = 0;
      scoreTotal = 0;
      qIdx = 0;
      picked = null;
      checked = false;
      updateScore();
      renderQuiz();
    }
  });

  qModes.addEventListener('click', e => {
    const b = e.target.closest('[data-qm]');
    if (!b) return;
    qMode = b.dataset.qm;
    qModes.querySelectorAll('[data-qm]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    qIdx = 0;
    const first = list()[0];
    const prev = first ? answered.get(first.id) : null;
    picked = prev ? prev.picked : null;
    checked = Boolean(prev);
    renderQuiz();
  });

  updateScore();
  renderQuiz();
}
