import { normalizeForSearch } from './normalize';

interface IndexedEntry<T> {
  item: T;
  order: number;
  texts: { full: string; words: string[]; compact: string }[];
}

function isSubsequence(needle: string, haystack: string): boolean {
  let i = 0;
  for (const ch of haystack) {
    if (ch === needle[i]) i++;
    if (i === needle.length) return true;
  }
  return false;
}

/** Scores one normalised text against a normalised query. 0 = no match. */
function scoreText(text: IndexedEntry<unknown>['texts'][number], query: string): number {
  if (text.full === query) return 1000;
  if (text.full.startsWith(query)) return 500;

  let score = 0;
  for (const token of query.split(' ')) {
    if (text.words.some((w) => w.startsWith(token))) score += 100;
    else if (text.full.includes(token)) score += 50;
    else if (text.compact.includes(token)) score += 40;
    else if (token.length >= 3 && isSubsequence(token, text.compact)) score += 10;
    else return 0;
  }
  return score;
}

export interface SearchIndex<T> {
  /** Best matches first. An empty query returns no results. */
  search(query: string, limit?: number): T[];
}

/**
 * Builds a small in-memory fuzzy search index (accent- and case-insensitive).
 * Ranking: exact > prefix > every query word matching a word prefix > substring > subsequence.
 * Ties keep the shorter text first, then the original order.
 */
export function createSearchIndex<T>(
  items: readonly T[],
  getTexts: (item: T) => string | readonly string[],
): SearchIndex<T> {
  const entries: IndexedEntry<T>[] = items.map((item, order) => {
    const raw = getTexts(item);
    const list = typeof raw === 'string' ? [raw] : raw;
    return {
      item,
      order,
      texts: list.map((t) => {
        const full = normalizeForSearch(t);
        return { full, words: full.split(' '), compact: full.replaceAll(' ', '') };
      }),
    };
  });

  return {
    search(query, limit = 10) {
      const q = normalizeForSearch(query);
      if (!q) return [];
      const scored: { entry: IndexedEntry<T>; score: number; length: number }[] = [];
      for (const entry of entries) {
        let best = 0;
        let length = Infinity;
        for (const text of entry.texts) {
          const s = scoreText(text, q);
          if (s > best || (s === best && s > 0 && text.full.length < length)) {
            best = s;
            length = text.full.length;
          }
        }
        if (best > 0) scored.push({ entry, score: best, length });
      }
      scored.sort(
        (a, b) => b.score - a.score || a.length - b.length || a.entry.order - b.entry.order,
      );
      return scored.slice(0, limit).map((s) => s.entry.item);
    },
  };
}
