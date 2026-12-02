/* ===== Интерактивная логика вкладки «Лекции»: навигация, тест и тренажёр клитик ===== */
(function () {
  const root = document.getElementById('tab-lec');
  if (!root) return;

  /* --- 1. Фильтр частей и оглавление --- */
  const partBtns = [...root.querySelectorAll('[data-lec-part]')];
  const partSections = [...root.querySelectorAll('.lec-part[data-part]')];
  let activePart = 'all';

  function setPart(part) {
    activePart = part;
    partBtns.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lecPart === part));
    });
    partSections.forEach(sec => {
      sec.hidden = part !== 'all' && sec.dataset.part !== part;
    });
  }

  partBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      setPart(btn.dataset.lecPart || 'all');
    });
  });

  root.querySelectorAll('.lec-toc a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const targetId = (link.getAttribute('href') || '').slice(1);
      const needPart = link.dataset.jumpPart;
      if (activePart !== 'all' && needPart && activePart !== needPart) {
        setPart('all');
      }
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  setPart('all');

  /* --- 2. Тест по конспекту (16 вопросов строго по материалам лекций) --- */
  const QUESTIONS = [
    {
      id: 'q1',
      topic: 'p1',
      ref: 'Раздел 5',
      stem: 'В оппозиции «Т – Д» (Пражская ФШ) какой член является немаркированным и в чью пользу обычно происходит нейтрализация?',
      options: [
        'Немаркированный член — «Т»; нейтрализация обычно происходит в пользу немаркированного члена',
        'Немаркированный член — «Д»; нейтрализация обычно происходит в пользу маркированного члена',
        'Оба члена равноправны, поэтому направление нейтрализации всегда случайно',
        'Немаркированный член — «Т», но нейтрализация происходит в пользу маркированного «Д»'
      ],
      correct: 0,
      explain: 'В оппозиции «Т – Д» немаркированный член — «Т» (его статистический вес больше и его лингвотехнически легче произносить). Нейтрализация в языках обычно происходит в пользу немаркированного представителя оппозиции.'
    },
    {
      id: 'q2',
      topic: 'p1',
      ref: 'Раздел 5',
      stem: 'Что такое архифонема в концепции Пражской фонологической школы?',
      options: [
        'Фонема, которая никогда не вступает в оппозиции',
        'Набор дифференциальных признаков, общих для двух фонем, появляющийся в позиции нейтрализации',
        'Любой безударный гласный, подвергшийся качественной редукции',
        'Сочетание двух фонем на стыке морфем'
      ],
      correct: 1,
      explain: 'В Пражской ФШ архифонема — набор дифференциальных признаков, общих для двух фонем в позиции нейтрализации (например, КОЗ и КОС — [коС]).'
    },
    {
      id: 'q3',
      topic: 'p1',
      ref: 'Раздел 6',
      stem: 'Почему американский дескриптивизм (Л. Блумфилд) оказался близок взглядам Ленинградской (Щербовской) ФШ?',
      options: [
        'Обе школы полностью отказались от понятия дифференциального признака',
        'Дескриптивисты разработали процедуру членения речевого потока на фонемы речевосприятия',
        'Обе школы строили классификацию только на акустических признаках с помощью аппаратуры',
        'Дескриптивисты опирались исключительно на историю славянских языков'
      ],
      correct: 1,
      explain: 'Американские дескриптивисты разработали процедуру членения речевого потока на фонемы речевосприятия, что сближало их с ЛФШ (Петербургской / Щербовской школой).'
    },
    {
      id: 'q4',
      topic: 'p1',
      ref: 'Раздел 7',
      stem: 'Чем принципиально отличалась фонологическая классификация Р. О. Якобсона (1950-е гг.) от классификации Н. С. Трубецкого?',
      options: [
        'Она строилась на акустических бинарных признаках (12 признаков) и была универсальной для всех языков мира',
        'Она описывала только русский и чешский языки на основе артикуляционных признаков',
        'Она исключала гласные из системы дифференциальных признаков',
        'Она опиралась только на орфографический облик слова'
      ],
      correct: 0,
      explain: 'Р. О. Якобсон создал универсальную двоичную систему из 12 дифференциальных признаков, построенную на акустических характеристиках, пригодную для описания фонологических систем всех языков мира.'
    },
    {
      id: 'q5',
      topic: 'p1',
      ref: 'Раздел 7',
      stem: 'Как в терминологии генеративистов соотносятся фонемы речепроизводства и фонемы речевосприятия?',
      options: [
        'Фонемы речепроизводства — поверхностные; фонемы речевосприятия — глубинные',
        'Фонемы речепроизводства — глубинные; фонемы речевосприятия — поверхностные',
        'Оба типа называются архифонемами',
        'В генеративной фонологии различаются только сегментные и суперсегментные фонемы'
      ],
      correct: 1,
      explain: 'В генеративной фонологии фонемы речепроизводства — это глубинные фонемы, а фонемы речевосприятия — поверхностные фонемы.'
    },
    {
      id: 'q6',
      topic: 'p1',
      ref: 'Раздел 8',
      stem: 'Как Л. Р. Зиндер трактует долгий мягкий шипящий [ш’:] (грузчик, щи, возчик, счистить)?',
      options: [
        'Как самостоятельную особую фонему /ш’:/',
        'Как реализацию бифонемного сочетания /шч/',
        'Как позиционный вариант фонемы /с’/',
        'Как трифонемное сочетание /счш/'
      ],
      correct: 1,
      explain: 'Исходя из того, что в русском языке нет оппозиции по долготе–краткости и морфемная граница не проходит внутри фонемы, Л. Р. Зиндер рассматривает [ш’:] как реализацию сочетания фонем /шч/ (/грушчик/, /шчи/, /во́шчик/, /шчи́с’т’ит’/).'
    },
    {
      id: 'q7',
      topic: 'p1',
      ref: 'Раздел 9',
      stem: 'Вследствие какого исторического фонетического процесса этимологическое *вед-ти перешло в «вести»?',
      options: [
        'Ассимиляции по мягкости',
        'Диссимиляции зубных смычных (дт > ст)',
        'Редукции безударного гласного',
        'Огубления согласного перед гласным'
      ],
      correct: 1,
      explain: 'Переход *вед-ти → веСТи произошёл вследствие диссимиляции зубных смычных дт > ст (Раздел 9).'
    },
    {
      id: 'q8',
      topic: 'p2',
      ref: 'Раздел 10',
      stem: 'На какие два подраздела распадается просодический раздел фонетики?',
      options: [
        'На морфонологию и этимологию',
        'На акцентологию и интонологию',
        'На орфоэпию и графику',
        'На сегментную и генеративную фонетику'
      ],
      correct: 1,
      explain: 'Просодические явления сводятся к ударению и интонации, поэтому просодический раздел распадается на акцентологию и интонологию.'
    },
    {
      id: 'q9',
      topic: 'p2',
      ref: 'Раздел 11',
      stem: 'Как Л. В. Щерба определял синтагму?',
      options: [
        'Как любое сочетание двух слогов с одним ударением',
        'Как фонетическое единство, выражающее единое смысловое целое в процессе речи-мысли',
        'Как строго грамматическую основу предложения, всегда совпадающую с синтаксическим членением',
        'Как минимальную смыслоразличительную единицу языка'
      ],
      correct: 1,
      explain: 'По Л. В. Щербе, синтагма — фонетическое единство, выражающее единое смысловое целое в процессе речи-мысли (при доминирующей роли смысловой стороны; совпадение с синтаксическим членением необязательно).'
    },
    {
      id: 'q10',
      topic: 'p2',
      ref: 'Раздел 12',
      stem: 'Какой признак, по данным экспериментально-фонетических исследований, является существенной характеристикой русского словесного ударения?',
      options: [
        'Исключительно повышение музыкального тона',
        'Наибольшая громкость ударного гласного во всех словах без исключения',
        'Бо́льшая длительность ударного гласного по сравнению с безударным',
        'Обязательное совпадение ударения с первым слогом слова'
      ],
      correct: 2,
      explain: 'Громкость зависит от качества гласного и близости к началу слова (в «сады́» безударный [а] сильнее ударного [ы́]), поэтому существенной характеристикой русского словесного ударения является бо́льшая длительность ударного гласного.'
    },
    {
      id: 'q11',
      topic: 'p2',
      ref: 'Раздел 12',
      stem: 'На какой слог падает фиксированное ударение в польском, чешском/венгерском и большинстве тюркских языков?',
      options: [
        'Польский — последний; чешский и венгерский — предпоследний; тюркские — первый',
        'Чешский и венгерский — первый; польский — предпоследний; большинство тюркских — последний',
        'Во всех перечисленных языках ударение разноместное и подвижное',
        'Чешский и венгерский — последний; польский — первый; тюркские — предпоследний'
      ],
      correct: 1,
      explain: 'Фиксированное ударение: чешский и венгерский — на первом слоге, польский — на предпоследнем, большинство тюркских — на последнем.'
    },
    {
      id: 'q12',
      topic: 'p3',
      ref: 'Раздел 13',
      stem: 'Кем предложено разделение клитик на абсолютные и относительные (1977 г.)?',
      options: [
        'Н. С. Трубецким',
        'С. С. Высотским',
        'Л. Блумфилдом',
        'Р. О. Якобсоном'
      ],
      correct: 1,
      explain: 'Разделение клитик на абсолютные и относительные предложено С. С. Высотским («Звук речи в контексте», М., 1977).'
    },
    {
      id: 'q13',
      topic: 'p3',
      ref: 'Раздел 13',
      stem: 'Почему союзы «но», «то... то» (мороз, но солнце; овёс то рос, то полёг) относятся к относительным проклитикам?',
      options: [
        'Потому что они всегда перетягивают ударение с существительного',
        'Потому что всегда сохраняют в произношении звук [о] (отсутствие качественной редукции)',
        'Потому что стоят после ударного слова',
        'Потому что полностью сливаются со словом, как в «досада»'
      ],
      correct: 1,
      explain: 'Союзы «но» и «то... то» всегда сохраняют в произношении звук [о] ([н°о̃ ∪ с°о́нцъ/ы], [т°о ∪ р°о́с]), то есть сохраняют фонетический признак самостоятельного слова.'
    },
    {
      id: 'q14',
      topic: 'p3',
      ref: 'Раздел 13',
      stem: 'Какая особенность редукции характерна для союза «да» и частицы «так» как относительных проклитик?',
      options: [
        'В них всегда произносится ударный [а́]',
        'В них произносится [ъ] вне зависимости от положения по отношению к ударению',
        'В них гласный полностью выпадает в любом слоге',
        'В них всегда сохраняется [о]'
      ],
      correct: 1,
      explain: 'В союзе «да» (река да море [дъ ∪ м°о́̃р’ь]) и частице «так» (Попросят, так вымою [тък ∪ вы́мъ̃иу]) произносится [ъ] независимо от положения относительно ударения.'
    },
    {
      id: 'q15',
      topic: 'p3',
      ref: 'Раздел 14',
      stem: 'Какой вариант произношения предлога «меж» в строке Пушкина «Меж ними всё рождало споры» является абсолютной проклитикой?',
      options: [
        '[м’и̃ж-н’и́̃м’ъ̃]',
        '[м’э̃ж ∪ н’и́̃м’ь]',
        '[м’э̃ш ∪ н’и́̃м’ъ̃]',
        '[м’иэ̃ш ∪ н’и́̃м’ъ̃]'
      ],
      correct: 0,
      explain: 'При произношении [м’и̃ж-н’и́̃м’ъ̃] предлог «меж» выступает как абсолютная проклитика; варианты с [э̃] или оглушённым конечным [ш] — относительная проклитика.'
    },
    {
      id: 'q16',
      topic: 'p3',
      ref: 'Раздел 15',
      stem: 'Чем побочное (грависное) ударение отличается от основного словесного ударения в русском языке?',
      options: [
        'Оно всегда стоит после основного ударения в конце слова',
        'Оно обозначается знаком акута [´] и обязательно при каждом произнесении',
        'Оно стоит ближе к началу слова, обозначается грависом [`] и факультативно в речи',
        'Оно встречается только у односложных предлогов'
      ],
      correct: 2,
      explain: 'Побочное (дополнительное, грависное) ударение стоит ближе к началу слова, обозначается знаком [`] и является факультативным (может присутствовать не всегда).'
    }
  ];

  const LETTERS = ['А', 'Б', 'В', 'Г'];
  const topicBtns = [...root.querySelectorAll('[data-q-topic]')];
  const qScore = document.getElementById('lec-q-score');
  const qBar = document.getElementById('lec-q-bar');
  const qCounter = document.getElementById('lec-q-counter');
  const qRef = document.getElementById('lec-q-ref');
  const qStem = document.getElementById('lec-q-stem');
  const qOpts = document.getElementById('lec-q-opts');
  const qFb = document.getElementById('lec-q-fb');
  const qFbTag = document.getElementById('lec-q-fb-tag');
  const qFbText = document.getElementById('lec-q-fb-text');
  const qPrev = document.getElementById('lec-q-prev');
  const qNext = document.getElementById('lec-q-next');
  const qReset = document.getElementById('lec-q-reset');

  let activeTopic = 'all';
  let qIndex = 0;
  const selections = {};

  function getFilteredQuestions() {
    return activeTopic === 'all' ? QUESTIONS : QUESTIONS.filter(q => q.topic === activeTopic);
  }

  function renderQuiz() {
    const list = getFilteredQuestions();
    if (!list.length) return;
    if (qIndex >= list.length) qIndex = 0;
    const q = list[qIndex];
    const picked = Object.prototype.hasOwnProperty.call(selections, q.id) ? selections[q.id] : null;

    let answered = 0;
    let correct = 0;
    list.forEach(item => {
      if (Object.prototype.hasOwnProperty.call(selections, item.id)) {
        answered++;
        if (selections[item.id] === item.correct) correct++;
      }
    });

    qScore.textContent = `Верно: ${correct} из ${answered} (всего ${list.length})`;
    qBar.style.width = `${Math.round((answered / list.length) * 100)}%`;
    qCounter.textContent = `Вопрос ${qIndex + 1} из ${list.length}`;
    qRef.textContent = q.ref;
    qStem.textContent = q.stem;

    qOpts.innerHTML = '';
    q.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lec-qopt';
      if (picked !== null) {
        btn.disabled = true;
        if (idx === q.correct) btn.classList.add('is-right');
        else if (idx === picked) btn.classList.add('is-wrong');
      }
      const key = document.createElement('span');
      key.className = 'lec-qopt-k';
      key.textContent = LETTERS[idx] || String(idx + 1);
      const txt = document.createElement('span');
      txt.textContent = optText;
      btn.append(key, txt);
      btn.addEventListener('click', () => {
        selections[q.id] = idx;
        renderQuiz();
      });
      qOpts.appendChild(btn);
    });

    if (picked !== null) {
      const isRight = picked === q.correct;
      qFb.hidden = false;
      qFb.className = 'lec-qfb ' + (isRight ? 'ok' : 'bad');
      qFbTag.textContent = isRight ? 'Верно' : 'Неверно';
      qFbText.textContent = q.explain;
    } else {
      qFb.hidden = true;
    }

    qPrev.disabled = qIndex === 0;
    qNext.disabled = qIndex === list.length - 1;
  }

  topicBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activeTopic = btn.dataset.qTopic || 'all';
      qIndex = 0;
      topicBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      renderQuiz();
    });
  });

  qPrev.addEventListener('click', () => {
    if (qIndex > 0) {
      qIndex--;
      renderQuiz();
    }
  });

  qNext.addEventListener('click', () => {
    const list = getFilteredQuestions();
    if (qIndex < list.length - 1) {
      qIndex++;
      renderQuiz();
    }
  });

  qReset.addEventListener('click', () => {
    const list = getFilteredQuestions();
    list.forEach(q => { delete selections[q.id]; });
    qIndex = 0;
    renderQuiz();
  });

  renderQuiz();

  /* --- 3. Мини-тренажёр: клитики и типы ударения (10 примеров со слайдов) --- */
  const CLITIC_CATS = [
    ['abs_pro', 'Абсолютная проклитика'],
    ['abs_enc', 'Абсолютная энклитика'],
    ['rel', 'Относительная клитика (проклитика / энклитика)'],
    ['weak', 'Слабое ударение [`]'],
    ['sec', 'Побочное (грависное) ударение [`]']
  ];

  const CLITIC_ITEMS = [
    {
      phrase: 'до ∪ са́да (выделено: «до»)',
      tr: 'ср. доса́да',
      category: 'abs_pro',
      explain: '«До» примыкает впереди ударного слова и полностью сливается с ним в одно фонетическое слово (Раздел 13).'
    },
    {
      phrase: 'ле́й ∪ ка (выделено: «ка»)',
      tr: 'ср. ле́йка',
      category: 'abs_enc',
      explain: 'Частица «ка» стоит после ударного слова и произносится как часть одного лексического слова — абсолютная энклитика (Раздел 13).'
    },
    {
      phrase: 'мороз, но солнце (выделено: «но»)',
      tr: '[н°о̃ ∪ с°о́нцъ/ы]',
      category: 'rel',
      explain: 'Союз «но» всегда сохраняет в произношении звук [о] без качественной редукции — относительная проклитика (Раздел 13).'
    },
    {
      phrase: 'вор он (выделено: «он»)',
      tr: '[в°о́р° ∪ он], ср. ворон [в°о́рън]',
      category: 'rel',
      explain: 'Местоимение «он» стоит после ударного слова, но сохраняет [о] — относительная энклитика (Раздел 13).'
    },
    {
      phrase: 'пѐред отхо́дом (выделено: «пѐред»)',
      tr: 'двусложный предлог',
      category: 'weak',
      explain: 'Некоторые двусложные и трёхсложные предлоги (пѐред, о̀коло) могут иметь слабое ударение [`] (Раздел 15).'
    },
    {
      phrase: 'ваго̀нострои́тельный (выделено: «ваго̀но-»)',
      tr: 'сложное слово',
      category: 'sec',
      explain: 'В сложных словах наряду с основным ударением ближе к началу слова возникает побочное (грависное) ударение [`] (Раздел 15).'
    },
    {
      phrase: 'вслед облаку (выделено: «вслед»)',
      tr: '[фсл’··эт° ∪ о́блъку]',
      category: 'rel',
      explain: 'Производный предлог «вслед» сохраняет фонетические признаки самостоятельного слова, включая оглушение конечного согласного — относительная проклитика (Раздел 13).'
    },
    {
      phrase: 'Поговори хоть ты со мной (выделено: «хоть»)',
      tr: '[пъгъвΛр’и́-хът’]',
      category: 'abs_enc',
      explain: 'При примыкании к предшествующему слову «Поговори» частица «хоть» в варианте [пъгъвΛр’и́-хът’] — абсолютная энклитика (Раздел 14).'
    },
    {
      phrase: 'у́тро бы̀ло моро́зное (выделено: «бы̀ло»)',
      tr: 'связка «быть»',
      category: 'weak',
      explain: 'Связки «быть», «стать» относятся к словам, которые могут иметь слабое ударение [`] (Раздел 15).'
    },
    {
      phrase: 'а̀мортиза́ция (выделено: «а̀-»)',
      tr: 'многосложное слово элементарной структуры',
      category: 'sec',
      explain: 'Побочное (грависное) ударение [`] возможно и у многосложных слов элементарной структуры (а̀мортиза́ция, у̀ниверсите́т) (Раздел 15).'
    }
  ];

  const clScore = document.getElementById('lec-cl-score');
  const clNum = document.getElementById('lec-cl-num');
  const clPhrase = document.getElementById('lec-cl-phrase');
  const clTr = document.getElementById('lec-cl-tr');
  const clCats = document.getElementById('lec-cl-cats');
  const clFb = document.getElementById('lec-cl-fb');
  const clFbTag = document.getElementById('lec-cl-fb-tag');
  const clFbText = document.getElementById('lec-cl-fb-text');
  const clNext = document.getElementById('lec-cl-next');
  const clReset = document.getElementById('lec-cl-reset');

  let clIdx = 0;
  let clAnswered = 0;
  let clGood = 0;
  let clPicked = null;

  function renderClitic() {
    const item = CLITIC_ITEMS[clIdx];
    clScore.textContent = `Верно: ${clGood} / ${clAnswered}`;
    clNum.textContent = `Пример ${clIdx + 1} из ${CLITIC_ITEMS.length} · определите явление`;
    clPhrase.textContent = item.phrase;
    clTr.textContent = item.tr;

    clCats.innerHTML = '';
    CLITIC_CATS.forEach(([key, label]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lec-qopt';
      btn.textContent = label;
      if (clPicked !== null) {
        btn.disabled = true;
        if (key === item.category) btn.classList.add('is-right');
        else if (key === clPicked) btn.classList.add('is-wrong');
      }
      btn.addEventListener('click', () => {
        if (clPicked !== null) return;
        clPicked = key;
        clAnswered++;
        if (key === item.category) clGood++;
        renderClitic();
      });
      clCats.appendChild(btn);
    });

    if (clPicked !== null) {
      const ok = clPicked === item.category;
      clFb.hidden = false;
      clFb.className = 'lec-qfb ' + (ok ? 'ok' : 'bad');
      clFbTag.textContent = ok ? 'Верно' : 'Неверно';
      clFbText.textContent = item.explain;
    } else {
      clFb.hidden = true;
    }

    clNext.textContent = clIdx === CLITIC_ITEMS.length - 1 ? 'К первому примеру' : 'Следующий пример';
  }

  clNext.addEventListener('click', () => {
    clIdx = (clIdx + 1) % CLITIC_ITEMS.length;
    clPicked = null;
    renderClitic();
  });

  clReset.addEventListener('click', () => {
    clIdx = 0;
    clAnswered = 0;
    clGood = 0;
    clPicked = null;
    renderClitic();
  });

  renderClitic();
})();
