import { CONFIG } from './config.js';

// ─── Level ────────────────────────────────────────────────────────────────────

export function getActiveLevel() {
  return localStorage.getItem('active_level') || 'college';
}

export function setActiveLevel(level) {
  localStorage.setItem('active_level', level);
}

// ─── Daily seed ───────────────────────────────────────────────────────────────

function getDailySeed() {
  return new Date().toISOString().slice(0, 10);
}

function seededRandom(seed, index) {
  const str = seed + '_' + index;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) / 2147483647;
}

// ─── Questions ────────────────────────────────────────────────────────────────

export function getDailyQuestions(allQuestions, category, count = CONFIG.QUESTIONS_PER_CATEGORY) {
  const seed = getDailySeed();
  const pool = allQuestions[category];
  const level = getActiveLevel();
  const seen = getSeenIds(category, level);
  const fresh = pool.filter(q => !seen.includes(q.id));
  const source = fresh.length >= count ? fresh : pool;

  const shuffled = [...source].sort((a, b) =>
    seededRandom(seed, a.id) - seededRandom(seed, b.id)
  );
  return shuffled.slice(0, count);
}

export function getSeenIds(category, level = getActiveLevel()) {
  try {
    const raw = localStorage.getItem(`seen_${level}_${category}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function markQuestionsAsSeen(category, ids) {
  const level = getActiveLevel();
  const existing = getSeenIds(category, level);
  const merged = [...new Set([...existing, ...ids])];
  localStorage.setItem(`seen_${level}_${category}`, JSON.stringify(merged.slice(-200)));
}

// ─── Play state (namespaced by level) ─────────────────────────────────────────

export function hasPlayedToday() {
  const today = new Date().toISOString().slice(0, 10);
  const level = getActiveLevel();
  return localStorage.getItem(`last_play_${level}`) === today;
}

export function markPlayedToday(scores, wrongAnswers = []) {
  const today = new Date().toISOString().slice(0, 10);
  const level = getActiveLevel();
  localStorage.setItem(`last_play_${level}`, today);
  localStorage.setItem(`scores_${level}_${today}`, JSON.stringify(scores));
  localStorage.setItem(`wrong_${level}_${today}`, JSON.stringify(wrongAnswers));

  const total = Object.values(scores).reduce((s, c) => s + c.correct, 0);
  const best = getBestScore();
  if (best === null || total > best.total) {
    localStorage.setItem(`best_score_${level}`, JSON.stringify({ total, date: today }));
  }
}

export function getTodayScores() {
  const today = new Date().toISOString().slice(0, 10);
  const level = getActiveLevel();
  try {
    const raw = localStorage.getItem(`scores_${level}_${today}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getTodayWrongAnswers() {
  const today = new Date().toISOString().slice(0, 10);
  const level = getActiveLevel();
  try {
    const raw = localStorage.getItem(`wrong_${level}_${today}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getBestScore() {
  const level = getActiveLevel();
  try {
    const raw = localStorage.getItem(`best_score_${level}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// ─── Défi Drapeaux record ─────────────────────────────────────────────────────

export function getDefiFlagRecord() {
  try {
    const raw = localStorage.getItem('defi_drapeaux_record');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveDefiFlagRecord(niveau) {
  const record = getDefiFlagRecord();
  if (record === null || niveau > record.niveau) {
    const date = new Date().toISOString().slice(0, 10);
    localStorage.setItem('defi_drapeaux_record', JSON.stringify({ niveau, date }));
    return true;
  }
  return false;
}

// ─── Défi Capitales record ────────────────────────────────────────────────────

export function getDefiCapitaleRecord() {
  try {
    const raw = localStorage.getItem('defi_capitales_record');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveDefiCapitaleRecord(niveau) {
  const record = getDefiCapitaleRecord();
  if (record === null || niveau > record.niveau) {
    const date = new Date().toISOString().slice(0, 10);
    localStorage.setItem('defi_capitales_record', JSON.stringify({ niveau, date }));
    return true;
  }
  return false;
}

// ─── Défi Logos record ────────────────────────────────────────────────────────

export function getDefiLogoRecord() {
  try {
    const raw = localStorage.getItem('defi_logos_record');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveDefiLogoRecord(niveau) {
  const record = getDefiLogoRecord();
  if (record === null || niveau > record.niveau) {
    const date = new Date().toISOString().slice(0, 10);
    localStorage.setItem('defi_logos_record', JSON.stringify({ niveau, date }));
    return true;
  }
  return false;
}

// ─── Défi Logos record mensuel ────────────────────────────────────────────────

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function getDefiLogoMonthlyRecord() {
  try {
    const raw = localStorage.getItem('defi_logos_monthly_record');
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data.month === currentMonth() ? data : null;
  } catch {
    return null;
  }
}

export function saveDefiLogoMonthlyRecord(niveau) {
  const current = getDefiLogoMonthlyRecord();
  if (current === null || niveau > current.niveau) {
    const date = new Date().toISOString().slice(0, 10);
    localStorage.setItem('defi_logos_monthly_record', JSON.stringify({ niveau, date, month: currentMonth() }));
    return true;
  }
  return false;
}

// ─── Helper générique pour records géo ───────────────────────────────────────

function makeGeoRecordFns(key) {
  return {
    get: () => {
      try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : null; } catch { return null; }
    },
    save: (niveau) => {
      const rec = makeGeoRecordFns(key).get();
      if (rec === null || niveau > rec.niveau) {
        localStorage.setItem(key, JSON.stringify({ niveau, date: new Date().toISOString().slice(0, 10) }));
        return true;
      }
      return false;
    },
    getMonthly: () => {
      try {
        const r = localStorage.getItem(key + '_monthly'); if (!r) return null;
        const d = JSON.parse(r); return d.month === currentMonth() ? d : null;
      } catch { return null; }
    },
    saveMonthly: (niveau) => {
      const cur = makeGeoRecordFns(key).getMonthly();
      if (cur === null || niveau > cur.niveau) {
        localStorage.setItem(key + '_monthly', JSON.stringify({ niveau, date: new Date().toISOString().slice(0, 10), month: currentMonth() }));
        return true;
      }
      return false;
    }
  };
}

// ─── Défi Départements ───────────────────────────────────────────────────────
const _dep = makeGeoRecordFns('defi_departements_record');
export const getDefiDepartementsRecord      = _dep.get;
export const saveDefiDepartementsRecord     = _dep.save;
export const getDefiDepartementsMonthly     = _dep.getMonthly;
export const saveDefiDepartementsMonthly    = _dep.saveMonthly;

// ─── Défi Villes ─────────────────────────────────────────────────────────────
const _vil = makeGeoRecordFns('defi_villes_record');
export const getDefiVillesRecord            = _vil.get;
export const saveDefiVillesRecord           = _vil.save;
export const getDefiVillesMonthly           = _vil.getMonthly;
export const saveDefiVillesMonthly          = _vil.saveMonthly;

// ─── Défi Pays ───────────────────────────────────────────────────────────────
const _pays = makeGeoRecordFns('defi_pays_record');
export const getDefiPaysRecord              = _pays.get;
export const saveDefiPaysRecord             = _pays.save;
export const getDefiPaysMonthly             = _pays.getMonthly;
export const saveDefiPaysMonthly            = _pays.saveMonthly;

// ─── Défi Régions ─────────────────────────────────────────────────────────────
const _reg = makeGeoRecordFns('defi_regions_record');
export const getDefiRegionsRecord           = _reg.get;
export const saveDefiRegionsRecord          = _reg.save;
export const getDefiRegionsMonthly          = _reg.getMonthly;
export const saveDefiRegionsMonthly         = _reg.saveMonthly;
