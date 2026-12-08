import { INITIAL_EXAMS, enrichQuestionWithBangla } from '../data/greVocabData';

const EXAMS_STORAGE_KEY = 'gre_dynamic_marking_exams_v2';
const RESULTS_STORAGE_KEY = 'gre_dynamic_marking_results_v1';

export function loadExams() {
  try {
    const raw = localStorage.getItem(EXAMS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(INITIAL_EXAMS));
      return INITIAL_EXAMS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_EXAMS;
    return parsed.map((exam) => ({
      ...exam,
      questions: (exam.questions || []).map(enrichQuestionWithBangla),
    }));
  } catch {
    return INITIAL_EXAMS;
  }
}

export function saveExams(exams) {
  try {
    localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(exams));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function loadResults() {
  try {
    const raw = localStorage.getItem(RESULTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Hydrate bilingual display text on previously stored results without altering scores or markingSnapshot
    return parsed.map((result) => ({
      ...result,
      questionResults: (result.questionResults || []).map((qr) =>
        enrichQuestionWithBangla(qr)
      ),
    }));
  } catch {
    return [];
  }
}

export function saveResults(results) {
  try {
    localStorage.setItem(RESULTS_STORAGE_KEY, JSON.stringify(results));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetAllPlatformData() {
  try {
    localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(INITIAL_EXAMS));
    localStorage.setItem(RESULTS_STORAGE_KEY, JSON.stringify([]));
  } catch {
    // Ignore
  }
  return {
    exams: INITIAL_EXAMS,
    results: [],
  };
}
