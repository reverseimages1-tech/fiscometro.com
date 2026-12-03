// "Recenti" (spec §6 #9): last 5 calculations, stored ONLY in this browser (localStorage).
// Every access is wrapped: storage can be blocked (private mode) and the tool must still work.

export interface RecentCf {
  code: string;
  cognome: string;
  nome: string;
  sesso: 'M' | 'F';
  /** gg/mm/aaaa as typed */
  data: string;
  placeCode: string;
  placeValidFrom: string;
  estero: boolean;
}

const KEY = 'fiscometro:cf:recenti';
const MAX = 5;

export function readRecenti(): RecentCf[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as RecentCf[]) : [];
    return Array.isArray(list) ? list.slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function saveRecente(item: RecentCf): RecentCf[] {
  const list = [item, ...readRecenti().filter((r) => r.code !== item.code)].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage unavailable: keep the list in memory for this page only.
  }
  return list;
}

export function clearRecenti(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
