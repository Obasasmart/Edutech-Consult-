import { Scholarship } from '../types/content';

export type ScholarshipDeadlineState = 'expired' | 'closing_soon' | 'upcoming' | 'open';

export interface ScholarshipTimingInfo {
  state: ScholarshipDeadlineState;
  label: string;
  shortLabel: string;
  daysRemaining: number | null;
  isExpired: boolean;
  isClosingSoon: boolean;
  isUpcoming: boolean;
}

function parseIsoDayUtc(isoDate?: string): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate.trim())) return null;
  const [y, m, d] = isoDate.trim().split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  return Number.isFinite(utc) ? utc : null;
}

function getTodayUtcDay(): number {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

export function getScholarshipTiming(
  scholarship: Pick<Scholarship, 'openingDate' | 'deadline'>,
  closingSoonThresholdDays = 14
): ScholarshipTimingInfo {
  const today = getTodayUtcDay();
  const deadlineMs = parseIsoDayUtc(scholarship.deadline);
  const openingMs = parseIsoDayUtc(scholarship.openingDate);

  if (deadlineMs === null) {
    return {
      state: 'open',
      label: 'Check official deadline',
      shortLabel: 'Open',
      daysRemaining: null,
      isExpired: false,
      isClosingSoon: false,
      isUpcoming: false,
    };
  }

  const daysRemaining = Math.round((deadlineMs - today) / (1000 * 60 * 60 * 24));

  if (daysRemaining < 0) {
    return {
      state: 'expired',
      label: `Closed ${Math.abs(daysRemaining)} day${Math.abs(daysRemaining) === 1 ? '' : 's'} ago`,
      shortLabel: 'Expired',
      daysRemaining,
      isExpired: true,
      isClosingSoon: false,
      isUpcoming: false,
    };
  }

  if (openingMs !== null && openingMs > today) {
    const daysToOpen = Math.round((openingMs - today) / (1000 * 60 * 60 * 24));
    return {
      state: 'upcoming',
      label: `Opens in ${daysToOpen} day${daysToOpen === 1 ? '' : 's'}`,
      shortLabel: 'Upcoming',
      daysRemaining,
      isExpired: false,
      isClosingSoon: false,
      isUpcoming: true,
    };
  }

  if (daysRemaining <= closingSoonThresholdDays) {
    const text =
      daysRemaining === 0
        ? 'Closes today'
        : daysRemaining === 1
          ? 'Closes tomorrow (1 day left)'
          : `Closing soon · ${daysRemaining} days left`;
    return {
      state: 'closing_soon',
      label: text,
      shortLabel: daysRemaining === 0 ? 'Closes Today' : 'Closing Soon',
      daysRemaining,
      isExpired: false,
      isClosingSoon: true,
      isUpcoming: false,
    };
  }

  return {
    state: 'open',
    label: `Open · ${daysRemaining} days remaining`,
    shortLabel: 'Open',
    daysRemaining,
    isExpired: false,
    isClosingSoon: false,
    isUpcoming: false,
  };
}

export function isScholarshipInternational(s: Pick<Scholarship, 'country' | 'categories'>): boolean {
  const c = (s.country || '').trim().toLowerCase();
  if (s.categories.includes('International scholarships')) return true;
  return Boolean(c) && c !== 'nigeria';
}

export function formatScholarshipDate(isoDate?: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate.trim())) return isoDate || '—';
  const [y, m, d] = isoDate.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function slugifyScholarshipTitle(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 140);
}
