/* ===== Чистая проверяемая логика оценивания для раздела «Тренировка» ===== */

/**
 * Разбирает слово с дефисами слогоделения (напр. 'в_ро-зо-ва-той') в массив символов
 * без дефисов и набор корректных индексов границ слогов.
 * Индекс границы k означает разрыв между chars[k] и chars[k + 1].
 */
export function parseSyllableWord(hyphenated) {
  const chars = [];
  const breaks = new Set();
  for (const ch of String(hyphenated || '')) {
    if (ch === '-') {
      if (chars.length > 0) breaks.add(chars.length - 1);
    } else {
      chars.push(ch);
    }
  }
  return { chars, breaks: [...breaks].sort((a, b) => a - b) };
}

/**
 * Оценивает выбранные пользователем границы слогов.
 */
export function evaluateSyllableBreaks(hyphenated, selectedIndices) {
  const { chars, breaks } = parseSyllableWord(hyphenated);
  const expected = new Set(breaks);
  const picked = new Set(
    Array.from(selectedIndices || []).filter(i => Number.isInteger(i) && i >= 0 && i < chars.length - 1)
  );
  const correctBreaks = [];
  const missingBreaks = [];
  const extraBreaks = [];

  for (const idx of expected) {
    if (picked.has(idx)) correctBreaks.push(idx);
    else missingBreaks.push(idx);
  }
  for (const idx of picked) {
    if (!expected.has(idx)) extraBreaks.push(idx);
  }

  return {
    allRight: missingBreaks.length === 0 && extraBreaks.length === 0,
    correctBreaks,
    missingBreaks,
    extraBreaks,
    expectedBreaks: breaks,
  };
}

/**
 * Оценивает ответ по слову из Задания 1 (Состав фонем по МФШ и ПФШ).
 */
export function evaluatePhonemeItem(item, answer) {
  const mfshCountOk = Number(answer?.mfshCount) === item.mfshCount;
  const pfshCountOk = Number(answer?.pfshCount) === item.pfshCount;
  const mfshFormOk = String(answer?.mfsh || '') === item.mfsh;
  const pfshFormOk = String(answer?.pfsh || '') === item.pfsh;
  return {
    mfshCountOk,
    pfshCountOk,
    mfshFormOk,
    pfshFormOk,
    allRight: mfshCountOk && pfshCountOk && mfshFormOk && pfshFormOk,
  };
}

/**
 * Оценивает ответ по минимальной паре из Задания 2.
 * userDiverges: boolean (true — МФШ расходится с ПФШ, false — МФШ согласуется).
 */
export function evaluatePairItem(item, userDiverges) {
  if (typeof userDiverges !== 'boolean') {
    return { valid: false, right: false };
  }
  return {
    valid: true,
    right: userDiverges === Boolean(item.mfshDiverges),
  };
}

/**
 * Оценивает ответ по слову из Задания 5 (Гиперфонемы).
 */
export function evaluateHyperItem(item, pickedOption) {
  const clean = String(pickedOption || '');
  return {
    valid: clean.length > 0,
    right: clean === item.hyperAnswer,
    expected: item.hyperAnswer,
  };
}

/**
 * Оценивает классификацию аллофонов слова (Задание 6: «невтерпёж» и «Словно»).
 */
export function evaluateAllophoneStrip(sounds, selections) {
  const counts = {
    'основной': 0,
    'комбинаторный': 0,
    'позиционный': 0,
    'позиционно-комбинаторный': 0,
  };
  let right = 0;
  let answered = 0;
  const perSound = sounds.map((item, idx) => {
    const picked = selections?.[idx] || '';
    if (picked) {
      answered++;
      if (Object.prototype.hasOwnProperty.call(counts, picked)) counts[picked]++;
    }
    const ok = picked === item.type;
    if (ok) right++;
    return { index: idx, sound: item.sound, picked, expected: item.type, ok };
  });

  return {
    total: sounds.length,
    answered,
    right,
    allRight: right === sounds.length,
    counts,
    perSound,
  };
}

/**
 * Оценивает ответ по чередованию из Задания 7 (живое / историческое + процесс).
 */
export function evaluateAlternationItem(item, pickedType, pickedProcess) {
  const typeOk = pickedType === item.type;
  const processOk = pickedProcess === item.process;
  return {
    typeOk,
    processOk,
    allRight: typeOk && processOk,
  };
}

/**
 * Считает общий прогресс подготовки по 10 блокам раздела «Тренировка».
 */
export function computeTrainingReadiness(completedIds, stationIds) {
  const valid = new Set(stationIds);
  let done = 0;
  for (const id of completedIds || []) {
    if (valid.has(id)) done++;
  }
  const total = stationIds.length;
  return {
    done,
    total,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}
