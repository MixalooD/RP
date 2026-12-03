export const NS = '\u032f'; // combining inverted breve below
export const AC = '\u0301'; // combining acute accent
export const TL = '\u0303'; // combining tilde
export const I_NS = 'и' + NS;
export const Y_NS = 'ы' + NS;
export const U_NS = 'у' + NS;
export const E_NS = 'э' + NS;
export const LI_NS = 'i' + NS;

const tr = s => '<span class="tr">' + s + '</span>';
const b = s => '<b>' + s + '</b>';
const acc = v => v + AC;

/* ---------- Phoneme <j> determinator & course algorithm ---------- */

export const ALG_QUESTIONS = {
  A: '‹j› перед ударным гласным?',
  B: '‹j› в интервокальной позиции?',
  D: '‹j› перед [и́]?',
  E: '‹j› перед [у́] или [о́]?',
  C: '‹j› в интервокальной позиции?',
  F: '‹j› перед [у]?',
  G: '‹j› перед [у]?',
};

export const ALG_TREE = {
  A: ['B', 'C'],
  B: ['D', 'E'],
  D: ['R0', 'E'],
  E: ['Rjo', 'Rj'],
  C: ['F', 'G'],
  F: ['Rio', 'R0'],
  G: ['Rio', 'Ri'],
};

export const ALG_RESULTS = {
  Rj: { sym: '[j]', ex: 'я, съезд, моя, соловьи', var_: 'v1' },
  Rjo: { sym: '[j°]', ex: 'юг, лью, мою́, ёж, моё', var_: 'v3' },
  R0: { sym: 'Ø', ex: 'знает, строить, свои', var_: 'v4' },
  Rio: { sym: '[' + LI_NS + '°]', ex: 'мóю, юбилей, бурью', var_: 'v3' },
  Ri: { sym: '[' + LI_NS + ']', ex: 'край, майка, ядро, подворье, ульи', var_: 'v2' },
};

export function availJ(state) {
  const pre = state.prev === 'vow' && ['c', 'end'].includes(state.next);
  const need = {
    str: ['v', 'u', 'i'].includes(state.next),
    pstr: pre,
    vq: pre,
  };
  const dis = { next: [], vq: [] };
  if (state.prev !== 'vow') dis.next = ['c', 'son', 'end'];
  if (state.pstr === 'n') dis.vq = ['e'];
  return { need, dis };
}

export function fixJ(state) {
  const nextState = { ...state };
  const { dis } = availJ(nextState);
  if (dis.next.includes(nextState.next)) nextState.next = 'v';
  if (dis.vq.includes(nextState.vq)) nextState.vq = 'w';
  return nextState;
}

const makeRes = (var_, psym, ptext, nsym, ntext, status, cmp) => ({
  var_,
  psym,
  ptext,
  nsym,
  ntext,
  status,
  cmp,
});

export function resolveJPosition(state) {
  const { prev, next, str, vq, pstr } = state;
  const ex = (w, t) => w + ' ' + tr(t);

  if (next === 'o') {
    const Wo = {
      pause: ['ёж', '[' + b('j°') + '•' + acc('о') + 'ш]'],
      cons: ['бьёт', '[б’' + b('j°') + '•' + acc('о') + 'т]'],
      vow: ['моё', '[мʌ' + TL + b('j°') + '•' + acc('о') + ']'],
    }[prev];
    return makeRes(
      'v3',
      '[j°]',
      ex(Wo[0], Wo[1]) +
        '. На слайде 3 огубление показано только перед [у], но транскрипция презентации огубляет согласные и перед [о́]: [м°о́•ю], [пʌдв°о́•р’…]. Значит, [j°] перед [о́] следует из её же правил.',
      '[j]',
      'П. 1: «ёж» — сильный [j]. Огубление ‹j› в этом списке не отмечено, хотя согласные перед [о] у Панова огубляются: бе[з°] Оли (с. 113).',
      'refine',
      'По сути то же: Панов просто не отмечает огубление [j] отдельно.'
    );
  }

  if (prev === 'pause') {
    if (next === 'v') {
      return str === 's'
        ? makeRes('v1', '[j]', ex('я', '[' + b('j') + '•' + acc('а') + ']'), '[j]', 'П. 1: яд, ёж.', 'agree', 'Оба источника: сильный [j].')
        : makeRes(
            null,
            '[' + I_NS + ']?',
            'В презентации позиция отдельно не названа. По логике варианта 2 (безударный слог) — [и̯].',
            '[' + I_NS + ']',
            `П. 2: ядро ${tr('[' + b(I_NS) + 'идр' + acc('о') + ']')}. П. 3: после твёрдого согласного — ${tr('[' + Y_NS + ']')}: вот ядро ${tr('[вот' + b(Y_NS) + 'идр' + acc('о') + ']')}.`,
            'only',
            'Позицию прямо разбирает только Панов.'
          );
    }
    if (next === 'u') {
      return str === 's'
        ? makeRes('v3', '[j°]', 'Вариант 3, «перед [у]»: юг ' + tr('[' + b('j°') + '•ук]') + ' (транскрипция по правилу презентации).', '[j]', 'П. 1: перед ударным — сонорный [j].', 'refine', 'Панов не выделяет огубленный [j°] в особый вариант.')
        : makeRes('v3', '[' + I_NS + '°]', 'Вариант 3: [j°] / [и̯°] перед [у].', '[' + U_NS + ']', `П. 4: юбилей ${tr('[' + b(U_NS) + 'уб’ил’' + acc('э') + I_NS + ']')}.`, 'refine', 'Панов доводит огубление до [у̯].');
    }
    if (next === 'i') {
      return makeRes(null, '—', 'Сочетание ‹j› + [и] в начале слова в примерах не встречается.', '—', 'У Панова тоже не разбирается.', 'none', 'Такой позиции в материале нет.');
    }
  }

  if (prev === 'cons') {
    if (next === 'v') {
      return str === 's'
        ? makeRes('v1', '[j]', ex('съезд', '[с' + b('j' + AC) + '•эст]'), '[j]', 'П. 1: лью (после ь, перед ударным).', 'agree', 'Оба источника: сильный [j].')
        : makeRes(
            'v2',
            '[' + I_NS + ']',
            ex('подворье', '[пʌдв°' + acc('о') + '•р’' + b(I_NS) + 'и/ь]'),
            '[' + I_NS + '] / [j]',
            'П-79, п. 2: перед безударными — [и̯]. П-67, § 385: после согласных — [j] при любом ударении.',
            'refine',
            'С учебником 1979 г. совпадает; в книге 1967 г. Панов писал здесь [j].'
          );
    }
    if (next === 'u') {
      return str === 's'
        ? makeRes('v3', '[j°]', 'Вариант 3: перед [у] — [j°]: лью ' + tr('[л’' + b('j°') + '•' + acc('у') + ']') + ' (по правилу презентации).', '[j]', 'П. 1: «лью» — прямо его пример сильного [j].', 'refine', 'Панов пишет здесь просто [j].')
        : makeRes('v3', '[' + I_NS + '°]', 'Вариант 3 + безударный слог (вариант 2): [и̯°].', '[' + I_NS + ']', 'Отдельно не разобрано; по п. 2 — неслоговой [и̯].', 'refine', 'Близко; Панов не отмечает огубление особо.');
    }
    if (next === 'i') {
      return str === 's'
        ? makeRes('v1', '[j]', ex('соловьи', '[сʌлʌв’' + b('j') + '•' + acc('и') + ']') + ' (по правилу варианта 1).', '[j]', 'П-67, § 385: после согласных — [j].', 'agree', 'Оба источника: [j].')
        : makeRes('v2', '[' + I_NS + ']', ex('ульи', '[' + acc('у') + 'л’' + b(I_NS) + 'ь]') + ' (по правилу варианта 2).', '[' + I_NS + ']', 'П. 2: перед безударным — [и̯].', 'agree', 'Оба источника: [и̯].');
    }
  }

  if (prev === 'vow') {
    const emo = ` В эмоциональной речи — глухой ${tr('[ç]')}: отдай! (п. 7).`;
    if (next === 'v') {
      return str === 's'
        ? makeRes('v1', '[j]', ex('моя', '[мʌ' + TL + b('j') + '•' + acc('а') + ']'), '[j]', 'П-67, § 385: после гласных перед ударным (но не [и́]) — [j].', 'agree', 'Оба источника: сильный [j].')
        : makeRes('v4', '[Ø]', ex('знает', '[зн' + acc('а') + 'ьт]'), '[' + I_NS + '] ~ Ø', `П. 6: ${tr('[ч’' + acc('а') + b(I_NS) + 'а]')} ~ ${tr('[ч’' + acc('а') + 'ӓ]')}; нуль заметен по сдвигу гласного кпереди.`, 'refine', 'Панов допускает и [и̯], и нуль, а нуль выдаёт продвинутый гласный.');
    }
    if (next === 'u') {
      return str === 's'
        ? makeRes('v3', '[j°]', 'Вариант 3: мою́ ' + tr('[мʌ' + TL + b('j°') + '•' + acc('у') + ']') + ' (по правилу презентации).', '[j]', 'П. 1: перед ударным — [j].', 'refine', 'Панов не выделяет огубленный [j°].')
        : makeRes('v3', '[j°] / [' + I_NS + '°]', ex('мóю', '[м°о' + TL + AC + '•' + b('j°') + '•у] / [м°' + acc('о') + '•' + b(I_NS + '°') + '•у]'), '[' + I_NS + '] ~ Ø', `П. 6: ${tr('[м' + acc('о') + b(I_NS) + 'у]')} ~ ${tr('[м' + acc('о') + 'ӱ]')}.`, 'refine', 'Панов добавляет нулевой вариант.');
    }
    if (next === 'i') {
      return str === 's'
        ? makeRes('v1', '[j]?', 'По правилу варианта 1 (ударный слог, после гласного) ожидался бы [j]: свои.', 'Ø', `П. 9: перед [и] — нуль: свои ${tr('[свʌ' + acc('и') + ']')}, левкои, горностаи.`, 'differ', 'Расходятся: презентация этот случай не выделяет, Панов даёт нуль.')
        : makeRes('v4', '[Ø]', ex('строить', '[стр' + acc('о') + 'ит’]') + ' — безударная интервокальная позиция.', 'Ø', 'П. 9: строить, строитель (Карцевский, Еськова).', 'agree', 'Оба источника: нуль.');
    }
    if (next === 'son') {
      return makeRes('v2', '[' + I_NS + ']', 'Вариант 2 (после гласного перед согласным): войн ' + tr('[в' + acc('о') + b(I_NS) + 'н]') + '.', '[и]', `П. 8: слоговой ${tr('[и]')}: войн = воин; в сценической речи — [и̯].`, 'differ', 'Расходятся: у Панова ‹j› здесь образует слог.');
    }

    const st = pstr === 's';
    const narrowNote = vq === 'i' ? ' После [и] перед ‹j› + согласный общеупотребительных слов почти нет; правило то же, что для [ы], [у].' : '';

    if (next === 'c') {
      if (st) {
        if (vq === 'w') return makeRes('v2', '[' + I_NS + ']', ex('майка', '[ма' + TL + AC + b(I_NS) + 'кʌ]') + ' — вариант 2 прямо называет ударный слог.', '[' + E_NS + ']', `П. 5: стá${tr('[' + b(E_NS) + ']')}ка.`, 'differ', 'Расходятся: [и̯] у презентации, [э̯] у Панова.');
        if (vq === 'e') return makeRes('v2', '[' + I_NS + ']', 'семейка — вариант 2: [и̯].', '[' + I_NS + '] / [' + E_NS + ']?', 'П. 5: будет ли [э̯] после ударного [э] (семейка), Панов считает невыясненным.', 'refine', 'Панов оставляет вопрос открытым.');
        return makeRes('v2', '[' + I_NS + ']', ex('буйный', '[б' + acc('у') + b(I_NS) + 'ныи̯]') + ' (по правилу варианта 2).' + narrowNote, '[' + I_NS + ']', 'П-67, § 385: после узких гласных перед согласным — [и̯].', 'agree', 'Оба источника: [и̯].');
      }
      if (vq === 'w') return makeRes('v2', '[' + I_NS + ']?', ex('войска', '[вʌ' + b(I_NS) + 'ск' + acc('а') + ']') + '. Вариант 2 прямо называет только ударный слог; для безударного [и̯] — по аналогии.', '[' + E_NS + ']', `П. 5: Айвазовский ${tr('[а' + b(E_NS) + '…]')} — здесь [а] как раз безударный: «язык в исходе дифтонга поднимается только до положения [э]».`, 'differ', 'Презентация говорит только об ударном слоге; Панов распространяет [э̯] и на безударный.');
      return makeRes('v2', '[' + I_NS + ']?', ex('буйвол', '[бу' + b(I_NS) + 'в' + acc('о') + 'л]') + '. Вариант 2 прямо называет только ударный слог; для безударного [и̯] — по аналогии.' + narrowNote, '[' + I_NS + ']', 'П-67, § 385: после узких гласных перед согласным — [и̯], ударение не оговаривается.', 'agree', 'Оба источника: [и̯].');
    }

    if (next === 'end') {
      if (st) {
        if (vq === 'w') return makeRes('v2', '[' + I_NS + ']', ex('край', '[кр' + acc('а') + b(I_NS) + ']'), '[' + E_NS + ']', `П. 5: игра${tr('[' + b(E_NS) + ']')} (играй!).` + emo, 'differ', 'Расходятся: [и̯] у презентации, [э̯] у Панова.');
        if (vq === 'e') return makeRes('v2', '[' + I_NS + ']', 'сумей — вариант 2: [и̯].', '[' + I_NS + '] / [' + E_NS + ']?', 'П. 5: после [э] (сумей) — вопрос открыт.' + emo, 'refine', 'Панов оставляет вопрос открытым.');
        if (vq === 'i') return makeRes('v2', '[' + I_NS + ']', ex('кий', '[к’' + acc('и') + b(I_NS) + ']') + ' (по правилу варианта 2).', '[' + I_NS + ']', 'П-67, § 385: после узких гласных перед # — [и̯].' + emo, 'agree', 'Оба источника: [и̯].');
        return makeRes('v2', '[' + I_NS + ']', ex('дуй', '[д' + acc('у') + b(I_NS) + ']') + ' (по правилу варианта 2).', '[' + I_NS + ']', 'П-67, § 385: после узких гласных перед # — [и̯].' + emo, 'agree', 'Оба источника: [и̯].');
      }
      if (vq === 'w') return makeRes('v2', '[' + I_NS + ']', ex('новой', '[н' + acc('о') + 'въ' + b(I_NS) + ']') + ' — вариант 2, «в абсолютном конце», ударение не оговаривается.', '[' + I_NS + '] / [' + E_NS + ']?', 'П. 5 говорит о [а], [о]; после редуцированного [ъ] (новой, старой) Панов этот случай отдельно не разбирает.' + emo, 'refine', 'Презентация даёт [и̯]; у Панова прямого ответа нет.');
      if (vq === 'i') return makeRes('v2', '[' + I_NS + ']', ex('синий', '[с’' + acc('и') + 'н’ь' + b(I_NS) + ']') + ' — вариант 2, «в абсолютном конце».', 'Ø + ↗', 'П. 10: [и] не произносится (синий, лисий, колоний); синий отличается от сини восходящим тоном закрытого слога.', 'differ', 'Расходятся: у Панова ‹j› выражена только интонацией.');
      return makeRes('v2', '[' + I_NS + ']', ex('добрый', '[д' + acc('о') + 'бры' + b(I_NS) + ']') + ' — вариант 2, «в абсолютном конце».', '[' + I_NS + ']', 'П. 10 про нуль касается только безударного [и] (синий), не [ы]. По § 385 (П-67) после узких — [и̯].' + emo, 'agree', 'Оба источника: [и̯]. Сравните с синий, где у Панова нуль.');
    }
  }

  return makeRes(null, '—', '—', '—', '—', 'none', '');
}

export function algAnswers(state) {
  const { prev, next, str } = state;
  const vowelNext = ['v', 'o', 'u', 'i'].includes(next);
  const stressed = next === 'o' || (vowelNext && str === 's');
  const inter = prev === 'vow' && vowelNext;
  return {
    A: stressed,
    B: inter,
    C: inter,
    D: next === 'i',
    E: next === 'u' || next === 'o',
    F: next === 'u',
    G: next === 'u',
  };
}

export function algRun(answers) {
  let node = 'A';
  const path = [];
  while (ALG_QUESTIONS[node]) {
    const yes = Boolean(answers[node]);
    path.push([node, yes]);
    node = ALG_TREE[node][yes ? 0 : 1];
  }
  return { res: node, path };
}

export function accomText(state) {
  const bits = [];
  if (state.prev === 'vow') bits.push('гласный перед ‹j› — продвинутый конец (V•)');
  if (['v', 'o', 'u', 'i'].includes(state.next)) bits.push('гласный после ‹j› — продвинутое начало (•V)');
  return bits.length
    ? 'Переднерядная аккомодация: ' + bits.join('; ') + '.'
    : 'Соседнего гласного после ‹j› нет; аккомодация только у предшествующего гласного, если он есть.';
}

const normSym = s => s.replace(/i/g, 'и').replace(/\[Ø\]/g, 'Ø').replace(/[?\s]/g, '');

export function algVsPres(presResult, algResult) {
  if (presResult.status === 'none') return ['none', 'Такой позиции в материале нет.'];
  const p = normSym(presResult.psym);
  const q = normSym(algResult.sym);
  if (presResult.psym.includes('?')) {
    return p === q
      ? ['gap', 'Презентация прямо эту позицию не называет; алгоритм даёт тот же ответ, что выводится по её логике.']
      : ['gap', 'Презентация прямо эту позицию не называет, а по её логике выходило бы ' + presResult.psym.replace('?', '') + '. Алгоритм даёт ' + algResult.sym + '.'];
  }
  if (p === q) return ['agree', 'Алгоритм совпадает с презентацией.'];
  if (p.includes('/') && p.split('/').includes(q)) return ['refine', 'Из двух вариантов презентации алгоритм оставляет один: ' + algResult.sym + '.'];
  return ['differ', 'Презентация: ' + presResult.psym + ', алгоритм: ' + algResult.sym + '.'];
}

/* ---------- MFSh consonant position resolver ---------- */

export function resolveMfshPosition(state) {
  if (state.where === 'end') {
    return { v: state.nend === 'noisy' ? 'vw1' : 'vw2', h: 'hs1' };
  }
  const n = state.nin;
  const v = { v: 'vs1', i: 'vs1', y: 'vs1', son: 'vs2', vv: 'vs3', noisy: 'vw1' }[n];
  let h;
  if (n === 'v') h = 'hs2';
  else if (n === 'i') h = 'hw1';
  else if (n === 'y') h = 'hw2';
  else h = state.hard === 'hard' ? 'hs3' : state.place === 'same' ? 'hw3' : 'hs4';
  return { v, h };
}

/* ---------- Sound characteristics & quiz evaluator ---------- */

export const PL = {
  gg: 'губно-губная',
  gz: 'губно-зубная',
  zub: 'переднеязычная зубная',
  pn: 'переднеязычная передненёбная',
  sr: 'среднеязычная',
  zd: 'заднеязычная',
};

export const MN = {
  fr: 'щелевая',
  st: 'смычная взрывная',
  af: 'аффриката (смычно-щелевая)',
  ns: 'смычная носовая',
  lat: 'боковая',
  tr: 'дрожащая',
};

export const VC = {
  gl: 'шумная глухая',
  zv: 'шумная звонкая',
  son: 'сонорная (звонкая)',
};

export const RY = { p: 'переднего ряда', s: 'среднего ряда', z: 'заднего ряда' };
export const PO = { v: 'верхнего подъёма', sr: 'среднего подъёма', n: 'нижнего подъёма', sn: 'средне-нижнего подъёма' };

const DORS = ['т', 'т’', 'д', 'д’', 'с', 'с’', 'з', 'з’', 'ц', 'н', 'н’', 'дз'];
const TWOF = ['ш', 'ж', 'ш’:', 'ж’:', 'ч’', 'дж’'];
const ONEF = ['с', 'с’', 'з', 'з’', 'ц', 'дз'];
const P = s => '&lt;' + s + '&gt;';
const HOMS = {
  m: [P('п'), P('п’'), P('б'), P('б’')].join(', '),
  n: [P('т'), P('т’'), P('д'), P('д’')].join(', '),
};

export function hardTxt(c) {
  if (c.s === 'ц' || c.s === 'ш' || c.s === 'ж') return 'твёрдая (непарная)';
  if (c.s === 'ч’' || c.s === 'j' || c.s === 'ш’:' || c.s === 'ж’:') return 'мягкая (непарная)';
  return c.soft ? 'мягкая' : 'твёрдая';
}

export function shapeTxt(c) {
  if (c.mn !== 'fr') return '';
  if (['с', 'з', 'с’', 'з’'].includes(c.s)) return 'круглощелевая';
  return 'плоскощелевая';
}

export function homTxt(c) {
  if (c.s === 'м' || c.s === 'м’') return 'гомоорганная с ' + HOMS.m + ' (носовая — неносовые)';
  if (c.s === 'н' || c.s === 'н’') return 'гомоорганная с ' + HOMS.n + ' (носовая — неносовые)';
  if (['п', 'п’', 'б', 'б’'].includes(c.s)) return 'гомоорганная с ' + P('м') + ', ' + P('м’');
  if (['т', 'т’', 'д', 'д’'].includes(c.s)) return 'гомоорганная с ' + P('н') + ', ' + P('н’');
  return '';
}

export function tipTxt(c) {
  if (c.pl !== 'zub' && c.pl !== 'pn') return '';
  if (DORS.includes(c.s)) return 'дорсальная (кончик языка опущен вниз)';
  if (c.s === 'л') return 'апикальная — кончик упирается во внутреннюю поверхность верхних зубов, а не в альвеолы';
  if (c.s === 'л’') return 'не апикальная (на слайде апикальна только твёрдая ' + P('л') + '; у Попова — апикальная)';
  if (c.s === 'ш' || c.s === 'ж' || c.s === 'р') return 'какуминальная — кончик загнут к твёрдому нёбу (Попов)';
  return 'по Попову — апикальная (на слайде апикальной названа только ' + P('л') + ')';
}

export function focTxt(c) {
  if (TWOF.includes(c.s)) return 'двухфокусная (шипящая)';
  if (ONEF.includes(c.s)) return 'однофокусная (свистящая)';
  return '';
}

export function cExtra(c) {
  return [
    ['положение кончика языка', tipTxt(c)],
    ['фокусность', focTxt(c)],
    ['гомоорганность', homTxt(c)],
  ].filter(x => x[1]);
}

export function cSteps(c, isAllo = false) {
  const sh = shapeTxt(c);
  return [
    ['', isAllo ? 'согласная (позиционный или факультативный вариант фонемы)' : 'согласная фонема'],
    ['место', PL[c.pl]],
    ['способ', c.mn === 'fr' ? `щелевая срединная, ${sh}` : MN[c.mn]],
    ['голосовые связки', VC[c.vc]],
    ['твёрдость / мягкость', hardTxt(c)],
    ['нёбная занавеска', c.nas ? 'носовая (занавеска опущена)' : 'ротовая (занавеска поднята)'],
  ];
}

export function vSteps(v) {
  return [
    ['', v.red ? 'гласный звук (безударный вариант фонемы)' : 'гласная фонема'],
    ['ряд', RY[v.ry]],
    ['подъём', PO[v.po]],
    ['лабиализованность', v.lab ? 'лабиализованная (огублённая)' : 'нелабиализованная'],
  ];
}

export const QUIZ_FIELDS = {
  c: [
    ['место', PL, 'pl'],
    ['способ', MN, 'mn'],
    ['голосовые связки', VC, 'vc'],
    ['твёрдость / мягкость', { 0: 'твёрдая', 1: 'мягкая' }, 'soft'],
    ['нёбная занавеска', { 0: 'ротовая', 1: 'носовая' }, 'nas'],
  ],
  v: [
    ['ряд', RY, 'ry'],
    ['подъём', { v: 'верхний', sr: 'средний', n: 'нижний' }, 'po'],
    ['лабиализованность', { 0: 'нелабиализованная', 1: 'лабиализованная' }, 'lab'],
  ],
};

export function evaluateSoundQuiz(type, item, answers) {
  const fields = QUIZ_FIELDS[type];
  let good = 0;
  const results = fields.map(([label, opts, key]) => {
    const want = String(item[key]);
    const got = String(answers[key] ?? '');
    const right = got === want;
    if (right) good++;
    return { key, label, right, expectedText: opts[want] };
  });
  return { good, total: fields.length, allCorrect: good === fields.length, results };
}

/* ---------- Navigation, theme, and GitHub Pages PWA validation ---------- */

export function resolveTab(hash, stored, validTabs = ['home', 'j', 'mfsh', 'nd', 'snd', 'lec', 'trn'], fallback = 'home') {
  const fromHash = String(hash || '').replace(/^#/, '');
  if (validTabs.includes(fromHash)) return fromHash;
  if (validTabs.includes(stored)) return stored;
  return fallback;
}

export function resolveTheme(stored) {
  return stored === 'auto' || stored === 'light' || stored === 'dark' ? stored : 'dark';
}

export function validateStudyHtml(html) {
  const str = String(html || '');
  return (
    str.slice(0, 2048).includes('<meta name="phonetics-app" content="1">') &&
    str.slice(-120).trimEnd().endsWith('</body></html>')
  );
}
