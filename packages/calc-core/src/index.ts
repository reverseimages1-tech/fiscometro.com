// Pure calculation engine: no DOM, no network, no dependencies (spec §2, §7).
export { roundHalfUp } from './money/round';
export { stripAccents, normalizeForSearch } from './text/normalize';
export { createSearchIndex, type SearchIndex } from './text/search';
export {
  compareDates,
  daysInMonth,
  formatDateInput,
  formatItalianDate,
  isLeapYear,
  isValidDate,
  parseItalianDate,
  toIsoDate,
  type DateParseError,
  type DateParseResult,
  type DateParts,
} from './date/date';
