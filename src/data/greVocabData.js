import gre333Words from './gre333Words.json';

/**
 * Complete Barron's GRE High-Frequency Vocabulary (333 Words)
 * loaded from gre333Words.json, including pronunciation, banglaMeaning,
 * and englishSynonym for every entry (#1 to #333).
 */
export const ALL_GRE_WORDS = gre333Words;

export const SYNONYM_BANGLA_MAP = Object.fromEntries(
  gre333Words.map((entry) => [entry.englishSynonym, entry.banglaMeaning])
);

function buildQuestionFromEntry(entry, index, allEntries) {
  const total = allEntries.length;
  const distractors = [];
  const usedMeanings = new Set([
    entry.englishSynonym.toLowerCase(),
    entry.banglaMeaning.toLowerCase(),
  ]);

  // Deterministic spread across the 333-word list so distractors are varied and non-duplicate
  let offset = 19;
  let attempts = 0;
  while (distractors.length < 3 && attempts < total) {
    const candidate = allEntries[(index + offset) % total];
    const synKey = candidate.englishSynonym.toLowerCase();
    const bnKey = candidate.banglaMeaning.toLowerCase();

    if (
      candidate.id !== entry.id &&
      !usedMeanings.has(synKey) &&
      !usedMeanings.has(bnKey)
    ) {
      distractors.push(candidate);
      usedMeanings.add(synKey);
      usedMeanings.add(bnKey);
    }
    offset += 29;
    attempts += 1;
  }

  const correctIndex = (entry.id - 1) % 4;
  const optionEntries = [...distractors];
  optionEntries.splice(correctIndex, 0, entry);

  const options = optionEntries.map((item) => item.englishSynonym);
  const optionMeaningsBn = optionEntries.map((item) => item.banglaMeaning);

  return {
    id: `q-gre-${entry.id}`,
    docNo: entry.id,
    word: entry.word,
    pronunciation: entry.pronunciation,
    prompt: `Which English synonym or definition best matches the GRE word '${entry.word}'?`,
    banglaPrompt: `GRE শব্দ '${entry.word}' (${entry.pronunciation})-এর সাথে কোন ইংরেজি সমার্থক শব্দ বা সংজ্ঞা সবচেয়ে ভালোভাবে মিলে?`,
    options,
    optionMeaningsBn,
    correctIndex,
    explanation: `Doc #${entry.id} — '${entry.word}' means ${entry.englishSynonym}.`,
    explanationBn: `'${entry.word}' (${entry.pronunciation}) শব্দের বাংলা অর্থ হলো: ${entry.banglaMeaning}।${
      entry.specialNotes ? ` নোট: ${entry.specialNotes}` : ''
    }`,
  };
}

export const ALL_333_QUESTIONS = gre333Words.map((entry, idx) =>
  buildQuestionFromEntry(entry, idx, gre333Words)
);

export const INITIAL_QUESTIONS_BY_WORD = Object.fromEntries(
  ALL_333_QUESTIONS.map((q) => [q.word, q])
);

export const INITIAL_EXAMS = [
  {
    id: 'exam-gre-part-1',
    title: "Barron's GRE 333 — Part 1 (Words #1–#50)",
    subtitle: 'Abate to Coagulate • Words #1–#50 from Barron GRE 333',
    status: 'published',
    durationMinutes: 35,
    createdAt: '2026-12-07T00:00:00.000Z',
    updatedAt: '2026-12-07T00:00:00.000Z',
    markingConfig: {
      enableNegativeMarking: true,
      allowDecimalMarks: true,
      correctMarks: 1,
      negativeMarks: 0.25,
      unansweredMarks: 0,
      passMarkPercentage: 50,
      maximumMarks: 50,
      autoCalculateMaxMarks: true,
    },
    questions: ALL_333_QUESTIONS.slice(0, 50),
  },
  {
    id: 'exam-gre-part-2',
    title: "Barron's GRE 333 — Part 2 (Words #51–#100)",
    subtitle: 'Coda to Dissonance • Words #51–#100 from Barron GRE 333',
    status: 'published',
    durationMinutes: 35,
    createdAt: '2026-12-07T00:00:00.000Z',
    updatedAt: '2026-12-07T00:00:00.000Z',
    markingConfig: {
      enableNegativeMarking: true,
      allowDecimalMarks: true,
      correctMarks: 1,
      negativeMarks: 0.5,
      unansweredMarks: 0,
      passMarkPercentage: 60,
      maximumMarks: 50,
      autoCalculateMaxMarks: true,
    },
    questions: ALL_333_QUESTIONS.slice(50, 100),
  },
  {
    id: 'exam-gre-part-3',
    title: "Barron's GRE 333 — Part 3 (Words #101–#175)",
    subtitle: 'Distend to Indeterminate • Words #101–#175 from Barron GRE 333',
    status: 'published',
    durationMinutes: 50,
    createdAt: '2026-12-07T00:00:00.000Z',
    updatedAt: '2026-12-07T00:00:00.000Z',
    markingConfig: {
      enableNegativeMarking: true,
      allowDecimalMarks: true,
      correctMarks: 1,
      negativeMarks: 0.25,
      unansweredMarks: 0,
      passMarkPercentage: 50,
      maximumMarks: 75,
      autoCalculateMaxMarks: true,
    },
    questions: ALL_333_QUESTIONS.slice(100, 175),
  },
  {
    id: 'exam-gre-part-4',
    title: "Barron's GRE 333 — Part 4 (Words #176–#250)",
    subtitle: 'Indigence to Precarious • Words #176–#250 from Barron GRE 333',
    status: 'published',
    durationMinutes: 50,
    createdAt: '2026-12-07T00:00:00.000Z',
    updatedAt: '2026-12-07T00:00:00.000Z',
    markingConfig: {
      enableNegativeMarking: true,
      allowDecimalMarks: true,
      correctMarks: 1,
      negativeMarks: 0.25,
      unansweredMarks: 0,
      passMarkPercentage: 50,
      maximumMarks: 75,
      autoCalculateMaxMarks: true,
    },
    questions: ALL_333_QUESTIONS.slice(175, 250),
  },
  {
    id: 'exam-gre-part-5',
    title: "Barron's GRE 333 — Part 5 (Words #251–#333)",
    subtitle: 'Precipitate to Zealot • Words #251–#333 from Barron GRE 333',
    status: 'published',
    durationMinutes: 55,
    createdAt: '2026-12-07T00:00:00.000Z',
    updatedAt: '2026-12-07T00:00:00.000Z',
    markingConfig: {
      enableNegativeMarking: true,
      allowDecimalMarks: true,
      correctMarks: 1,
      negativeMarks: 0.5,
      unansweredMarks: 0,
      passMarkPercentage: 60,
      maximumMarks: 83,
      autoCalculateMaxMarks: true,
    },
    questions: ALL_333_QUESTIONS.slice(250, 333),
  },
  {
    id: 'exam-gre-all-333',
    title: "Barron's GRE Complete 333-Word Grand Exam",
    subtitle: 'All 333 High-Frequency Words (#1–#333) from Barron GRE 333',
    status: 'published',
    durationMinutes: 180,
    createdAt: '2026-12-07T00:00:00.000Z',
    updatedAt: '2026-12-07T00:00:00.000Z',
    markingConfig: {
      enableNegativeMarking: false,
      allowDecimalMarks: false,
      correctMarks: 1,
      negativeMarks: 0,
      unansweredMarks: 0,
      passMarkPercentage: 50,
      maximumMarks: 333,
      autoCalculateMaxMarks: true,
    },
    questions: ALL_333_QUESTIONS,
  },
];

export const WORD_RANGE_MIN = 1;
export const WORD_RANGE_MAX = gre333Words.length; // 333

export const FIXED_SET_SIZE = 10;

export const FIXED_10_WORD_SETS = (() => {
  const sets = [];
  for (let start = 1, setNumber = 1; start <= WORD_RANGE_MAX; start += FIXED_SET_SIZE, setNumber += 1) {
    const end = Math.min(WORD_RANGE_MAX, start + FIXED_SET_SIZE - 1);
    const first = gre333Words[start - 1];
    const last = gre333Words[end - 1];
    const startPad = String(start).padStart(2, '0');
    const endPad = String(end).padStart(2, '0');
    const shortLabel = `${startPad}–${endPad}`;
    sets.push({
      id: `set-${start}-${end}`,
      setNumber,
      start,
      end,
      count: end - start + 1,
      label: `Set ${setNumber} (${shortLabel})`,
      shortLabel,
      firstWord: first?.word || '',
      lastWord: last?.word || '',
    });
  }
  return sets;
})();

/**
 * Resolves sorted Fixed Set objects from an array of set IDs and builds canonical metadata.
 */
export function resolveFixedSetsSelection(setIds = []) {
  const idSet = new Set(setIds);
  const selectedSets = FIXED_10_WORD_SETS.filter((s) => idSet.has(s.id));
  const totalWords = selectedSets.reduce((sum, s) => sum + s.count, 0);
  const rangeSummary = selectedSets.map((s) => s.shortLabel).join(' + ');
  const canonicalId =
    selectedSets.length === 1
      ? `fixed-set:${selectedSets[0].start}-${selectedSets[0].end}`
      : `fixed-sets:${selectedSets.map((s) => `${s.start}-${s.end}`).join('+')}`;

  let title = 'Set';
  if (selectedSets.length === 1) {
    const s = selectedSets[0];
    title = `Set ${s.setNumber} (${s.shortLabel})`;
  } else if (selectedSets.length > 1) {
    title =
      selectedSets.length <= 4
        ? `${selectedSets.map((s) => `Set ${s.setNumber}`).join(', ')} (${rangeSummary})`
        : `Merged Sets (${selectedSets.length} sets • ${totalWords} words)`;
  }

  return {
    selectedSets,
    totalWords,
    rangeSummary,
    canonicalId,
    title,
  };
}

/**
 * Generates questions by merging one or more Fixed 10-Word Sets (e.g. 1-10 + 11-20).
 */
export function generateMergedSetQuestions({
  setIds = [],
  shuffle = false,
  repeatMode = false,
  repeatRounds = 2,
} = {}) {
  const { selectedSets } = resolveFixedSetsSelection(setIds);
  if (selectedSets.length === 0) return [];

  const baseQuestions = ALL_333_QUESTIONS.filter((q) =>
    selectedSets.some((s) => q.docNo >= s.start && q.docNo <= s.end)
  ).map((q) => ({ ...q }));

  let generated = baseQuestions;

  if (repeatMode) {
    const rounds = Math.max(2, Math.min(5, Math.trunc(Number(repeatRounds) || 2)));
    const repeated = [];
    for (let r = 1; r <= rounds; r += 1) {
      for (const q of baseQuestions) {
        repeated.push({
          ...q,
          id: r === 1 ? q.id : `${q.id}-rep-${r}`,
        });
      }
    }
    generated = repeated;
  }

  if (shuffle) {
    for (let i = generated.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [generated[i], generated[j]] = [generated[j], generated[i]];
    }
  }

  return generated;
}

export const QUICK_WORD_RANGES = [
  { id: 'first-14', label: 'First 14 Words', start: 1, end: 14 },
  { id: 'first-50', label: 'First 50 Words', start: 1, end: 50 },
  { id: 'first-100', label: 'First 100 Words', start: 1, end: 100 },
  { id: 'first-150', label: 'First 150 Words', start: 1, end: 150 },
  { id: 'all-333', label: 'All 333 Words', start: 1, end: 333 },
];

/**
 * Validates starting and ending vocabulary word numbers (1–333, strict integers, start <= end).
 */
export function validateWordRange(startRaw, endRaw) {
  const errors = {};
  const parseStrictInt = (val) => {
    const str = String(val ?? '').trim();
    if (!str || !/^-?\d+$/.test(str)) return null;
    const num = Number(str);
    return Number.isInteger(num) ? num : null;
  };

  const startWord = parseStrictInt(startRaw);
  const endWord = parseStrictInt(endRaw);

  if (startWord === null) {
    errors.start = 'Starting word number must be a valid integer.';
  } else if (startWord < WORD_RANGE_MIN || startWord > WORD_RANGE_MAX) {
    errors.start = `Starting word number must be between ${WORD_RANGE_MIN} and ${WORD_RANGE_MAX}.`;
  }

  if (endWord === null) {
    errors.end = 'Ending word number must be a valid integer.';
  } else if (endWord < WORD_RANGE_MIN || endWord > WORD_RANGE_MAX) {
    errors.end = `Ending word number must be between ${WORD_RANGE_MIN} and ${WORD_RANGE_MAX}.`;
  }

  if (
    startWord !== null &&
    endWord !== null &&
    !errors.start &&
    !errors.end &&
    startWord > endWord
  ) {
    errors.range = `Starting word (${startWord}) cannot exceed ending word (${endWord}).`;
  }

  const valid = Object.keys(errors).length === 0;
  const totalWords = valid ? endWord - startWord + 1 : 0;

  return {
    valid,
    errors,
    startWord,
    endWord,
    totalWords,
  };
}

/**
 * Generates examination questions strictly from original vocabulary words [startWord..endWord].
 * Preserves original document serial numbers (docNo: 1..333).
 * Each selected word appears exactly once unless repeatMode is explicitly enabled.
 */
export function generateWordRangeQuestions({
  startWord,
  endWord,
  shuffle = false,
  repeatMode = false,
  repeatRounds = 2,
} = {}) {
  const validation = validateWordRange(startWord, endWord);
  if (!validation.valid) {
    return [];
  }

  const baseQuestions = ALL_333_QUESTIONS.filter(
    (q) => q.docNo >= validation.startWord && q.docNo <= validation.endWord
  ).map((q) => ({ ...q }));

  let generated = baseQuestions;

  if (repeatMode) {
    const rounds = Math.max(2, Math.min(5, Math.trunc(Number(repeatRounds) || 2)));
    const repeated = [];
    for (let r = 1; r <= rounds; r += 1) {
      for (const q of baseQuestions) {
        repeated.push({
          ...q,
          id: r === 1 ? q.id : `${q.id}-rep-${r}`,
        });
      }
    }
    generated = repeated;
  }

  if (shuffle) {
    for (let i = generated.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [generated[i], generated[j]] = [generated[j], generated[i]];
    }
  }

  return generated;
}

/**
 * Infers the default starting/ending word range for an existing exam based on its questions' docNo.
 */
export function getDefaultWordRangeForExam(exam) {
  const docNums = (exam?.questions || [])
    .map((q) => Number(q.docNo))
    .filter((n) => Number.isInteger(n) && n >= WORD_RANGE_MIN && n <= WORD_RANGE_MAX);

  if (docNums.length === 0) {
    return { start: 1, end: 50 };
  }
  return {
    start: Math.min(...docNums),
    end: Math.max(...docNums),
  };
}

/**
 * Dynamically slices or samples questions from the 333-word master bank.
 */
export function selectQuestionsFromWordBank({
  startNo = 1,
  endNo = 333,
  count = 0,
  shuffle = false,
} = {}) {
  const minNo = Math.max(1, Math.min(333, Number(startNo) || 1));
  const maxNo = Math.max(minNo, Math.min(333, Number(endNo) || 333));

  let pool = ALL_333_QUESTIONS.filter(
    (q) => q.docNo >= minNo && q.docNo <= maxNo
  ).map((q) => ({ ...q }));

  if (shuffle) {
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
  }

  const limit = Number(count);
  if (Number.isFinite(limit) && limit > 0 && limit < pool.length) {
    pool = pool.slice(0, limit);
  }

  return pool;
}

/**
 * Enriches a question object (for example, from earlier localStorage data)
 * with bilingual prompts, per-option Bangla meanings, and Bangla explanations.
 */
export function enrichQuestionWithBangla(question) {
  if (!question) return question;
  const known = INITIAL_QUESTIONS_BY_WORD[question.word];
  const optionMeaningsBn =
    question.optionMeaningsBn && question.optionMeaningsBn.some(Boolean)
      ? question.optionMeaningsBn
      : (question.options || []).map((opt) => SYNONYM_BANGLA_MAP[opt] || '');

  return {
    ...question,
    prompt:
      question.prompt && question.prompt.startsWith('Which English synonym')
        ? question.prompt
        : known?.prompt ||
          `Which English synonym or definition best matches the GRE word '${question.word}'?`,
    banglaPrompt:
      question.banglaPrompt ||
      known?.banglaPrompt ||
      `GRE শব্দ '${question.word}'-এর সাথে কোন ইংরেজি সমার্থক শব্দ বা সংজ্ঞা সবচেয়ে ভালোভাবে মিলে?`,
    optionMeaningsBn,
    explanation: question.explanation || known?.explanation || '',
    explanationBn:
      question.explanationBn ||
      known?.explanationBn ||
      (question.options?.[question.correctIndex]
        ? `'${question.word}' শব্দের সঠিক অর্থ: ${
            SYNONYM_BANGLA_MAP[question.options[question.correctIndex]] ||
            question.options[question.correctIndex]
          }।`
        : ''),
  };
}

/**
 * Parses bulk lines like "Word | English Synonym" or "No | Word | Synonym" or CSV
 * into 4-option multiple-choice questions using other entries as distractors.
 */
export function parseBulkVocabLines(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsedEntries = [];
  for (const line of lines) {
    const parts = line.includes('|')
      ? line.split('|').map((p) => p.trim())
      : line.includes('\t')
        ? line.split('\t').map((p) => p.trim())
        : line.split(',').map((p) => p.trim());

    if (parts.length >= 3 && /^\d+$/.test(parts[0])) {
      parsedEntries.push({
        docNo: Number(parts[0]),
        word: parts[1],
        synonym: parts.slice(2).join(', '),
      });
    } else if (parts.length >= 2) {
      parsedEntries.push({
        docNo: null,
        word: parts[0],
        synonym: parts.slice(1).join(', '),
      });
    }
  }

  const fallbackDistractors = gre333Words.map((e) => e.englishSynonym);
  const pool = [...parsedEntries.map((e) => e.synonym), ...fallbackDistractors];

  return parsedEntries.map((entry, idx) => {
    const distractors = [];
    for (const candidate of pool) {
      if (
        candidate &&
        candidate.toLowerCase() !== entry.synonym.toLowerCase() &&
        !distractors.includes(candidate)
      ) {
        distractors.push(candidate);
      }
      if (distractors.length === 3) break;
    }

    const correctIndex = idx % 4;
    const options = [...distractors];
    options.splice(correctIndex, 0, entry.synonym);

    return {
      id: `q-custom-${Date.now()}-${idx}`,
      docNo: entry.docNo,
      word: entry.word,
      prompt: `Which English synonym or definition best matches the GRE word '${entry.word}'?`,
      banglaPrompt: `GRE শব্দ '${entry.word}'-এর সাথে কোন ইংরেজি সমার্থক শব্দ বা সংজ্ঞা সবচেয়ে ভালোভাবে মিলে?`,
      options,
      optionMeaningsBn: options.map((opt) => SYNONYM_BANGLA_MAP[opt] || ''),
      correctIndex,
      explanation: `${entry.docNo ? `Doc #${entry.docNo} — ` : ''}'${entry.word}' means ${entry.synonym}.`,
      explanationBn: `'${entry.word}' শব্দের অর্থ হলো ${
        SYNONYM_BANGLA_MAP[entry.synonym] || entry.synonym
      }।`,
    };
  });
}
