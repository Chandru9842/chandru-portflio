import { ExperienceItem } from '../data/cmsMockData';

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

/**
 * Returns true if endDate is a non-empty date string (and not the literal word "Present").
 */
export function hasValidEndDate(endDate?: string | null): boolean {
  if (typeof endDate !== 'string') return false;
  const trimmed = endDate.trim();
  return trimmed.length > 0 && trimmed.toLowerCase() !== 'present';
}

/**
 * An experience entry is active / "Present" ONLY when isCurrent === true AND endDate is empty.
 * Whenever endDate has a value, the role is treated as completed even if a legacy record had isCurrent: true.
 */
export function isExperienceCurrent(
  exp?: { endDate?: string | null; isCurrent?: boolean } | null
): boolean {
  if (!exp) return false;
  return Boolean(exp.isCurrent) && !hasValidEndDate(exp.endDate);
}

/**
 * Normalizes endDate and isCurrent before persisting so they can never contradict each other.
 */
export function normalizeExperienceDateFields<
  T extends { endDate?: string; isCurrent?: boolean }
>(exp: T): T {
  const rawEnd = typeof exp.endDate === 'string' ? exp.endDate.trim() : '';
  const hasEnd = hasValidEndDate(rawEnd);
  const effectiveCurrent = Boolean(exp.isCurrent) && !hasEnd;
  return {
    ...exp,
    endDate: effectiveCurrent ? '' : hasEnd ? rawEnd : '',
    isCurrent: effectiveCurrent,
  };
}

/**
 * Deterministically parses flexible date strings such as:
 * "2025-07-15", "2025-07", "2025", "Jul 2025", "August 2026", "07/2025", etc.
 */
export function parseFlexibleExperienceDate(val?: string | null): Date | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.toLowerCase() === 'present') return null;

  // YYYY-MM-DD
  const isoDay = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoDay) {
    const [, y, m, d] = isoDay;
    return new Date(Number(y), Number(m) - 1, Number(d));
  }

  // YYYY-MM
  const isoMonth = trimmed.match(/^(\d{4})-(\d{1,2})$/);
  if (isoMonth) {
    const [, y, m] = isoMonth;
    return new Date(Number(y), Number(m) - 1, 1);
  }

  // MM/YYYY or MM-YYYY
  const slashMonth = trimmed.match(/^(\d{1,2})[/-](\d{4})$/);
  if (slashMonth) {
    const [, m, y] = slashMonth;
    const monthNum = Number(m);
    if (monthNum >= 1 && monthNum <= 12) {
      return new Date(Number(y), monthNum - 1, 1);
    }
  }

  // "Jul 2025", "July, 2025", "Sept 2025"
  const namedMonth = trimmed.match(/^([A-Za-z]+)[.,\s]+(\d{4})$/);
  if (namedMonth) {
    const monthIdx = MONTH_NAME_MAP[namedMonth[1].toLowerCase()];
    if (monthIdx !== undefined) {
      return new Date(Number(namedMonth[2]), monthIdx, 1);
    }
  }

  // "2025 Jul"
  const yearFirstNamed = trimmed.match(/^(\d{4})[.,\s]+([A-Za-z]+)$/);
  if (yearFirstNamed) {
    const monthIdx = MONTH_NAME_MAP[yearFirstNamed[2].toLowerCase()];
    if (monthIdx !== undefined) {
      return new Date(Number(yearFirstNamed[1]), monthIdx, 1);
    }
  }

  // YYYY only
  if (/^\d{4}$/.test(trimmed)) {
    return new Date(Number(trimmed), 0, 1);
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }

  const withDay = new Date(`1 ${trimmed}`);
  if (!Number.isNaN(withDay.getTime())) {
    return withDay;
  }

  return null;
}

/**
 * Formats a date string into LinkedIn's concise "MMM YYYY" representation when parseable.
 */
export function formatExperienceDatePart(val?: string | null): string {
  if (!val) return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase() === 'present') return 'Present';

  // Keep pure 4-digit year as-is
  if (/^\d{4}$/.test(trimmed)) {
    return trimmed;
  }

  const d = parseFlexibleExperienceDate(trimmed);
  if (d) {
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  }
  return trimmed;
}

/**
 * Calculates inclusive month duration strictly between startDate and endDate when endDate is provided.
 * Only uses today's date when the role is actively current (isCurrent === true && !hasValidEndDate(endDate)).
 */
export function calculateExperienceDurationLabel(
  startDate?: string,
  endDate?: string,
  isCurrent?: boolean
): string {
  const effectiveCurrent = isExperienceCurrent({ endDate, isCurrent });
  if (!startDate) return effectiveCurrent ? 'Current' : '';

  const start = parseFlexibleExperienceDate(startDate);
  if (!start) return '';

  const end = hasValidEndDate(endDate)
    ? parseFlexibleExperienceDate(endDate)
    : effectiveCurrent
    ? new Date()
    : null;

  if (!end) return '';

  const totalMonths = Math.max(
    1,
    (end.getFullYear() - start.getFullYear()) * 12 +
      (end.getMonth() - start.getMonth()) +
      1
  );
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  if (years > 0 && months > 0) {
    return `${years} yr${years > 1 ? 's' : ''} ${months} mo${months > 1 ? 's' : ''}`;
  }
  if (years > 0) return `${years} yr${years > 1 ? 's' : ''}`;
  return `${months} mo${months > 1 ? 's' : ''}`;
}

/**
 * Formats a start–end date range. Shows "Present" ONLY when isCurrent === true && endDate is empty.
 */
export function formatExperienceDateRange(
  startDate?: string,
  endDate?: string,
  isCurrent?: boolean,
  separator = ' – '
): string {
  const effectiveCurrent = isExperienceCurrent({ endDate, isCurrent });
  const s = formatExperienceDatePart(startDate);
  const e = effectiveCurrent
    ? 'Present'
    : hasValidEndDate(endDate)
    ? formatExperienceDatePart(endDate)
    : '';
  if (s && e) return `${s}${separator}${e}`;
  return s || e || '';
}

/**
 * LinkedIn-style chronological comparator:
 * 1. Active/Present roles (isCurrent === true && !endDate) first, ordered by most recent startDate desc.
 * 2. Completed roles next, ordered by most recent endDate desc, then most recent startDate desc.
 * 3. Deterministic tie-breaker using displayOrder / order / id.
 */
export function compareExperiencesChronologically(
  a: Pick<ExperienceItem, 'startDate' | 'endDate' | 'isCurrent' | 'displayOrder' | 'order' | 'id'>,
  b: Pick<ExperienceItem, 'startDate' | 'endDate' | 'isCurrent' | 'displayOrder' | 'order' | 'id'>
): number {
  const aCurrent = isExperienceCurrent(a);
  const bCurrent = isExperienceCurrent(b);

  if (aCurrent && !bCurrent) return -1;
  if (!aCurrent && bCurrent) return 1;

  const aStart = parseFlexibleExperienceDate(a.startDate)?.getTime() ?? Number.NEGATIVE_INFINITY;
  const bStart = parseFlexibleExperienceDate(b.startDate)?.getTime() ?? Number.NEGATIVE_INFINITY;

  if (aCurrent && bCurrent) {
    if (bStart !== aStart) return bStart - aStart;
  } else {
    const aEnd = parseFlexibleExperienceDate(a.endDate)?.getTime() ?? aStart;
    const bEnd = parseFlexibleExperienceDate(b.endDate)?.getTime() ?? bStart;
    if (bEnd !== aEnd) return bEnd - aEnd;
    if (bStart !== aStart) return bStart - aStart;
  }

  const aOrder = a.displayOrder ?? a.order ?? 999;
  const bOrder = b.displayOrder ?? b.order ?? 999;
  if (aOrder !== bOrder) return aOrder - bOrder;

  return Number(b.id || 0) - Number(a.id || 0);
}
