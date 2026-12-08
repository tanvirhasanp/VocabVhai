import { INITIAL_EXAMS, enrichQuestionWithBangla } from '../data/greVocabData';

const EXAMS_STORAGE_KEY = 'gre_dynamic_marking_exams_v2';
const CANDIDATE_NAME_KEY = 'gre_candidate_name_v1';

export function loadCandidateName() {
  try {
    return localStorage.getItem(CANDIDATE_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function saveCandidateName(name) {
  try {
    localStorage.setItem(CANDIDATE_NAME_KEY, String(name || ''));
  } catch {
    // Ignore storage errors
  }
}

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

export function resetAllPlatformData() {
  try {
    localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(INITIAL_EXAMS));
  } catch {
    // Ignore
  }
  return {
    exams: INITIAL_EXAMS,
    results: [],
  };
}
