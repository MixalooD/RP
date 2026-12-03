import test from 'node:test';
import assert from 'node:assert/strict';
import {
  availJ,
  fixJ,
  resolveJPosition,
  algAnswers,
  algRun,
  ALG_RESULTS,
  algVsPres,
  resolveMfshPosition,
  cSteps,
  vSteps,
  cExtra,
  evaluateSoundQuiz,
  resolveTab,
  resolveTheme,
  validateStudyHtml,
  I_NS,
  E_NS,
  U_NS,
  LI_NS,
} from './logic.js';
import {
  LECTURE_QUIZ,
  filterLectureQuiz,
  evaluateLectureChoice,
} from './lectures-data.js';
import {
  SKY_BOUNDS,
  CONSTELLATIONS,
  STARS,
  EDGES,
  CROSS_LINKS,
  generateBackgroundStars,
} from './sky-data.js';
import {
  computeOverviewCamera,
  clampCamera,
  zoomAtPoint,
  computeConstellationCamera,
  resolveSkySettings,
  filterTopicsByQuery,
  computeProgressStats,
} from './sky-logic.js';
import {
  TRAINING_STATIONS,
  T1_PHONEMES,
  T2_PAIRS,
  T3_ALLOPHONES,
  T5_TRAIN_ITEMS,
  T6_WORDS,
  ESENIN_DATA,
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

test('phoneme <j>: intervocalic stressed [и́] yields Ø in course algorithm and Panov, differs from presentation', () => {
  const state = { prev: 'vow', next: 'i', str: 's', pstr: 's', vq: 'w' };
  const pres = resolveJPosition(state);
  const run = algRun(algAnswers(state));
  const alg = ALG_RESULTS[run.res];
  const cmp = algVsPres(pres, alg);

  assert.equal(pres.nsym, 'Ø');
  assert.equal(pres.status, 'differ');
  assert.equal(alg.sym, 'Ø');
  assert.equal(cmp[0], 'gap');
});

test('phoneme <j>: stressed post-vowel wide [а/о] before consonant (майка) differs between presentation and Panov', () => {
  const state = { prev: 'vow', next: 'c', str: 's', pstr: 's', vq: 'w' };
  const pres = resolveJPosition(state);
  const run = algRun(algAnswers(state));

  assert.equal(pres.psym, `[${I_NS}]`);
  assert.equal(pres.nsym, `[${E_NS}]`);
  assert.equal(pres.status, 'differ');
  assert.equal(ALG_RESULTS[run.res].sym, `[${LI_NS}]`);
});

test('phoneme <j>: intervocalic unstressed [у] (мо́ю) refines two presentation variants to [i̯°]', () => {
  const state = { prev: 'vow', next: 'u', str: 'n', pstr: 's', vq: 'w' };
  const pres = resolveJPosition(state);
  const run = algRun(algAnswers(state));
  const alg = ALG_RESULTS[run.res];
  const cmp = algVsPres(pres, alg);

  assert.equal(pres.psym, `[j°] / [${I_NS}°]`);
  assert.equal(alg.sym, `[${LI_NS}°]`);
  assert.equal(cmp[0], 'refine');
});

test('phoneme <j>: initial unstressed [у] (юбилей) maps to [у̯] in Panov and [i̯°] in algorithm', () => {
  const state = { prev: 'pause', next: 'u', str: 'n', pstr: 's', vq: 'w' };
  const pres = resolveJPosition(state);
  const run = algRun(algAnswers(state));

  assert.equal(pres.nsym, `[${U_NS}]`);
  assert.equal(ALG_RESULTS[run.res].sym, `[${LI_NS}°]`);
});

test('phoneme <j>: stressed [о́] yields [j°] in both presentation and course algorithm', () => {
  const state = { prev: 'pause', next: 'o', str: 's', pstr: 's', vq: 'w' };
  const pres = resolveJPosition(state);
  const run = algRun(algAnswers(state));

  assert.equal(pres.psym, '[j°]');
  assert.equal(ALG_RESULTS[run.res].sym, '[j°]');
});

test('phoneme <j>: fixJ resets impossible next options when prev is not vowel', () => {
  const fixed = fixJ({ prev: 'pause', next: 'end', str: 's', pstr: 'n', vq: 'e' });
  assert.equal(fixed.next, 'v');
  assert.equal(fixed.vq, 'w');
  assert.deepEqual(availJ({ prev: 'cons', next: 'v', str: 's', pstr: 's', vq: 'w' }).dis.next, ['c', 'son', 'end']);
});

test('MFSh positions: word-final before noisy consonant is weak for voicing (vw1) and strong for softness (hs1)', () => {
  assert.deepEqual(
    resolveMfshPosition({ where: 'end', nin: 'v', nend: 'noisy', hard: 'hard', place: 'diff' }),
    { v: 'vw1', h: 'hs1' }
  );
});

test('MFSh positions: word-final before pause is positional devoicing (vw2) and strong for softness (hs1)', () => {
  assert.deepEqual(
    resolveMfshPosition({ where: 'end', nin: 'v', nend: 'pause', hard: 'hard', place: 'diff' }),
    { v: 'vw2', h: 'hs1' }
  );
});

test('MFSh positions: before [в]/[в’] is strong for voicing (vs3); before soft homorganic is weak for softness (hw3)', () => {
  assert.deepEqual(
    resolveMfshPosition({ where: 'in', nin: 'vv', nend: 'pause', hard: 'soft', place: 'diff' }),
    { v: 'vs3', h: 'hs4' }
  );
  assert.deepEqual(
    resolveMfshPosition({ where: 'in', nin: 'noisy', nend: 'pause', hard: 'soft', place: 'same' }),
    { v: 'vw1', h: 'hw3' }
  );
});

test('MFSh positions: before [и] is strong for voicing (vs1) and weak for softness (hw1)', () => {
  assert.deepEqual(
    resolveMfshPosition({ where: 'in', nin: 'i', nend: 'pause', hard: 'hard', place: 'diff' }),
    { v: 'vs1', h: 'hw1' }
  );
});

test('Sound classification: consonant [л] is apical dental lateral sonorant', () => {
  const c = { s: 'л', pl: 'zub', mn: 'lat', nas: 0, vc: 'son', soft: 0 };
  const steps = cSteps(c);
  const extra = cExtra(c);

  assert.equal(steps[1][1], 'переднеязычная зубная');
  assert.equal(steps[2][1], 'боковая');
  assert.equal(steps[3][1], 'сонорная (звонкая)');
  assert.ok(extra.some(([k, v]) => k === 'положение кончика языка' && v.includes('апикальная')));
});

test('Sound classification: consonant [с’] is round-fricative, dorsal, single-focus', () => {
  const c = { s: 'с’', pl: 'zub', mn: 'fr', nas: 0, vc: 'gl', soft: 1 };
  const steps = cSteps(c);
  const extra = cExtra(c);

  assert.ok(steps[2][1].includes('круглощелевая'));
  assert.ok(extra.some(([k, v]) => k === 'фокусность' && v.includes('однофокусная')));
  assert.ok(extra.some(([k, v]) => k === 'положение кончика языка' && v.includes('дорсальная')));
});

test('Sound classification: vowel [ʌ] is marked as unstressed reduced vowel sound', () => {
  const v = { s: 'ʌ', ry: 's', po: 'sn', lab: 0, red: 1 };
  const steps = vSteps(v);

  assert.equal(steps[0][1], 'гласный звук (безударный вариант фонемы)');
  assert.equal(steps[2][1], 'средне-нижнего подъёма');
});

test('Sound quiz evaluator scores full and partial answers accurately', () => {
  const consonant = { s: 'м', pl: 'gg', mn: 'ns', nas: 1, vc: 'son', soft: 0 };
  const full = evaluateSoundQuiz('c', consonant, { pl: 'gg', mn: 'ns', vc: 'son', soft: '0', nas: '1' });
  assert.equal(full.allCorrect, true);
  assert.equal(full.good, 5);

  const partial = evaluateSoundQuiz('c', consonant, { pl: 'gg', mn: 'st', vc: 'son', soft: '0', nas: '0' });
  assert.equal(partial.allCorrect, false);
  assert.equal(partial.good, 3);
  assert.equal(partial.results.find(r => r.key === 'mn').expectedText, 'смычная носовая');
});

test('Tab, theme, and HTML integrity helpers follow contract', () => {
  assert.equal(resolveTab('#j', 'mfsh'), 'j');
  assert.equal(resolveTab('#lec', 'mfsh'), 'lec');
  assert.equal(resolveTab('#home', 'mfsh'), 'home');
  assert.equal(resolveTab('#unknown', 'snd'), 'snd');
  assert.equal(resolveTab('', null), 'home');

  assert.equal(resolveTheme('dark'), 'dark');
  assert.equal(resolveTheme('light'), 'light');
  assert.equal(resolveTheme('auto'), 'auto');
  assert.equal(resolveTheme('anything-else'), 'dark');
  assert.equal(resolveTheme(null), 'dark');

  assert.equal(validateStudyHtml('<!doctype html><html><head><meta name="phonetics-app" content="1"></head><body>ok</body></html>'), true);
  assert.equal(validateStudyHtml('<!doctype html><html><head></head><body>ok</body></html>'), false);
  assert.equal(validateStudyHtml('<!doctype html><html><head><meta name="phonetics-app" content="1"></head><body>truncated'), false);
});

test('Lecture quiz bank covers Baudouin intro and all 4 parts with valid indices and explanations', () => {
  assert.equal(LECTURE_QUIZ.length, 33);
  assert.equal(filterLectureQuiz('all').length, 33);
  assert.equal(filterLectureQuiz('p0').length, 7);
  assert.equal(filterLectureQuiz('p1').length, 8);
  assert.equal(filterLectureQuiz('p2').length, 8);
  assert.equal(filterLectureQuiz('p3').length, 5);
  assert.equal(filterLectureQuiz('p4').length, 5);

  const ids = new Set();
  for (const q of LECTURE_QUIZ) {
    assert.ok(!ids.has(q.id), `duplicate quiz id ${q.id}`);
    ids.add(q.id);
    assert.ok(q.options.length === 4);
    assert.ok(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.options.length);
    assert.ok(q.exp.length > 15);
  }
});

test('Lecture quiz evaluator distinguishes correct, incorrect, and invalid selections', () => {
  const sample = LECTURE_QUIZ[0];
  assert.deepEqual(evaluateLectureChoice(sample, sample.correct), {
    valid: true,
    right: true,
    correctIndex: sample.correct,
  });
  const wrongIdx = (sample.correct + 1) % sample.options.length;
  assert.deepEqual(evaluateLectureChoice(sample, wrongIdx), {
    valid: true,
    right: false,
    correctIndex: sample.correct,
  });
  assert.deepEqual(evaluateLectureChoice(sample, -1), {
    valid: false,
    right: false,
    correctIndex: sample.correct,
  });
  assert.deepEqual(evaluateLectureChoice(sample, 99), {
    valid: false,
    right: false,
    correctIndex: sample.correct,
  });
});

test('Constellation dataset has valid cross-references and deterministic background stars', () => {
  const constIds = new Set(CONSTELLATIONS.map(c => c.id));
  const starIds = new Set();
  assert.equal(CONSTELLATIONS.length, 6);
  assert.ok(STARS.length >= 25);

  for (const s of STARS) {
    assert.ok(!starIds.has(s.id), `duplicate star id ${s.id}`);
    starIds.add(s.id);
    assert.ok(constIds.has(s.constellation), `unknown constellation ${s.constellation}`);
    assert.ok(s.x > 0 && s.x < SKY_BOUNDS.width);
    assert.ok(s.y > 0 && s.y < SKY_BOUNDS.height);
    assert.ok(['j', 'mfsh', 'nd', 'snd', 'lec', 'trn'].includes(s.target.tab));
  }

  for (const [a, b] of EDGES) {
    assert.ok(starIds.has(a) && starIds.has(b), `invalid edge ${a}-${b}`);
  }
  for (const link of CROSS_LINKS) {
    assert.ok(starIds.has(link.from) && starIds.has(link.to), `invalid cross-link ${link.from}-${link.to}`);
  }

  const bg1 = generateBackgroundStars(40, SKY_BOUNDS);
  const bg2 = generateBackgroundStars(40, SKY_BOUNDS);
  assert.deepEqual(bg1, bg2);
});

test('Sky camera math, search filter, progress stats, and settings respect constraints', () => {
  const vp = { width: 1200, height: 700 };
  const overview = computeOverviewCamera(vp, SKY_BOUNDS);
  assert.ok(overview.scale >= 0.55 && overview.scale <= 1.35);

  const zoomed = zoomAtPoint(overview, 1.5, 600, 350, vp, SKY_BOUNDS);
  assert.ok(zoomed.scale > overview.scale);

  const clamped = clampCamera({ x: 99999, y: -99999, scale: 10 }, vp, SKY_BOUNDS);
  assert.equal(clamped.scale, 2.8);
  assert.ok(clamped.x <= vp.width * 0.42 + 1);

  const focused = computeConstellationCamera('origins', STARS, { width: 390, height: 680 }, SKY_BOUNDS);
  assert.ok(focused.scale >= 0.55 && focused.scale <= 2.05);

  const hits = filterTopicsByQuery(STARS, 'Бодуэн');
  assert.ok(hits.some(s => s.id === 's-baudouin'));

  const stats = computeProgressStats(STARS, new Set(['s-baudouin', 's-mfsh-lec', 'non-existent']));
  assert.equal(stats.done, 2);
  assert.equal(stats.total, STARS.length);

  assert.deepEqual(resolveSkySettings(null, null, false), { skyEnabled: true, skyAnim: true });
  assert.deepEqual(resolveSkySettings(null, null, true), { skyEnabled: true, skyAnim: false });
  assert.deepEqual(resolveSkySettings('false', 'true', true), { skyEnabled: false, skyAnim: true });
});

test('Training dataset covers all 8 tasks, Esenin stanza, and valid blitz exam items', () => {
  assert.equal(TRAINING_STATIONS.length, 10);
  assert.equal(T1_PHONEMES.length, 6);
  assert.equal(T2_PAIRS.length, 12);
  assert.equal(T2_PAIRS.filter(p => p.mfshDiverges).length, 5);
  assert.equal(T3_ALLOPHONES.length, 8);
  assert.equal(T5_TRAIN_ITEMS.length, 5);
  assert.equal(T6_WORDS.nevterpyozh.sounds.length, 9);
  assert.equal(T6_WORDS.slovno.sounds.length, 6);
  assert.equal(ESENIN_DATA.markedSounds.length, 10);
  assert.equal(ESENIN_DATA.listvaPhonemes.length, 6);
  assert.equal(T7_ALTERNATIONS.length, 8);
  assert.equal(T8_SYLLABLES.lines.flat().length, 13);
  assert.equal(TRAINING_EXAM.length, 16);

  for (const w of T1_PHONEMES) {
    assert.ok(w.mfshOptions.includes(w.mfsh), `missing mfsh answer in options for ${w.id}`);
    assert.ok(w.pfshOptions.includes(w.pfsh), `missing pfsh answer in options for ${w.id}`);
  }
  for (const q of TRAINING_EXAM) {
    assert.equal(q.options.length, 4);
    assert.ok(q.correct >= 0 && q.correct < 4);
  }
});

test('Training evaluators grade phonemes, pairs, hyperphonemes, allophones, alternations, and syllables accurately', () => {
  const moem = T1_PHONEMES[0];
  assert.equal(
    evaluatePhonemeItem(moem, { mfshCount: 5, pfshCount: 4, mfsh: '<мо́йом>', pfsh: '/мо́им/' }).allRight,
    true
  );
  assert.equal(
    evaluatePhonemeItem(moem, { mfshCount: 4, pfshCount: 4, mfsh: '<мо́йом>', pfsh: '/мо́им/' }).allRight,
    false
  );

  assert.equal(evaluatePairItem(T2_PAIRS[0], false).right, true);
  assert.equal(evaluatePairItem(T2_PAIRS[1], true).right, true);
  assert.equal(evaluatePairItem(T2_PAIRS[1], null).valid, false);

  assert.equal(evaluateHyperItem(T5_TRAIN_ITEMS[1], '<о/а>').right, true);
  assert.equal(evaluateHyperItem(T5_TRAIN_ITEMS[0], 'Нет гиперфонемы').right, true);

  const nevCorrect = T6_WORDS.nevterpyozh.sounds.map(s => s.type);
  const nevRes = evaluateAllophoneStrip(T6_WORDS.nevterpyozh.sounds, nevCorrect);
  assert.equal(nevRes.allRight, true);
  assert.equal(nevRes.counts['основной'], 4);
  assert.equal(nevRes.counts['комбинаторный'], 2);
  assert.equal(nevRes.counts['позиционный'], 1);
  assert.equal(nevRes.counts['позиционно-комбинаторный'], 2);

  assert.equal(evaluateAlternationItem(T7_ALTERNATIONS[0], 'живое', 'качественная редукция (аканье)').allRight, true);
  assert.equal(evaluateAlternationItem(T7_ALTERNATIONS[0], 'историческое', 'качественная редукция (аканье)').allRight, false);

  const parsed = parseSyllableWord('сло-вно');
  assert.equal(parsed.chars.join(''), 'словно');
  assert.deepEqual(parsed.breaks, [2]);
  assert.equal(evaluateSyllableBreaks('сло-вно', [2]).allRight, true);
  const badSyl = evaluateSyllableBreaks('сло-вно', [3]);
  assert.equal(badSyl.allRight, false);
  assert.deepEqual(badSyl.missingBreaks, [2]);
  assert.deepEqual(badSyl.extraBreaks, [3]);

  assert.deepEqual(computeTrainingReadiness(['t1', 't8', 'bad-id'], ['t1', 't2', 't8', 'exam']), {
    done: 2,
    total: 4,
    percent: 50,
  });
});
