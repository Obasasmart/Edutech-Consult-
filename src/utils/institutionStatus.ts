import {
  AdmissionInstitutionType,
  DirectoryInstitutionType,
  InstitutionAdmissionUpdate,
} from '../types/content';

export interface AdmissionUpdateTiming {
  state: 'expired' | 'closing_soon' | 'upcoming' | 'open' | 'unscheduled';
  shortLabel: string;
  label: string;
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

export function getAdmissionUpdateTiming(
  item: Pick<InstitutionAdmissionUpdate, 'openingDate' | 'deadline' | 'expired'>,
  closingSoonDays = 14
): AdmissionUpdateTiming {
  if (item.expired) {
    return {
      state: 'expired',
      shortLabel: 'Expired',
      label: 'Marked closed / expired by admin',
      daysRemaining: null,
      isExpired: true,
      isClosingSoon: false,
      isUpcoming: false,
    };
  }

  const today = getTodayUtcDay();
  const deadlineMs = parseIsoDayUtc(item.deadline);
  const openingMs = parseIsoDayUtc(item.openingDate);

  if (deadlineMs === null) {
    if (openingMs !== null && openingMs > today) {
      const daysToOpen = Math.round((openingMs - today) / (1000 * 60 * 60 * 24));
      return {
        state: 'upcoming',
        shortLabel: 'Upcoming',
        label: `Opens in ${daysToOpen} day${daysToOpen === 1 ? '' : 's'}`,
        daysRemaining: null,
        isExpired: false,
        isClosingSoon: false,
        isUpcoming: true,
      };
    }
    return {
      state: 'unscheduled',
      shortLabel: 'Active Notice',
      label: 'Check official portal for closing date',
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
      shortLabel: 'Expired',
      label: `Closed ${Math.abs(daysRemaining)} day${Math.abs(daysRemaining) === 1 ? '' : 's'} ago`,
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
      shortLabel: 'Upcoming',
      label: `Opens in ${daysToOpen} day${daysToOpen === 1 ? '' : 's'}`,
      daysRemaining,
      isExpired: false,
      isClosingSoon: false,
      isUpcoming: true,
    };
  }

  if (daysRemaining <= closingSoonDays) {
    return {
      state: 'closing_soon',
      shortLabel: daysRemaining === 0 ? 'Closes Today' : 'Closing Soon',
      label:
        daysRemaining === 0
          ? 'Deadline is today'
          : daysRemaining === 1
            ? 'Closes tomorrow (1 day left)'
            : `Closes in ${daysRemaining} days`,
      daysRemaining,
      isExpired: false,
      isClosingSoon: true,
      isUpcoming: false,
    };
  }

  return {
    state: 'open',
    shortLabel: 'Open',
    label: `Open · ${daysRemaining} days remaining`,
    daysRemaining,
    isExpired: false,
    isClosingSoon: false,
    isUpcoming: false,
  };
}

export function slugifyInstitution(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 140);
}

export function mapToConsultationInstitutionType(
  type: DirectoryInstitutionType
): AdmissionInstitutionType {
  if (type === 'Federal Polytechnic' || type === 'State Polytechnic') return 'Polytechnic';
  if (type === 'College of Education') return 'College of Education';
  return 'University';
}

export function formatDirectoryDate(isoDate?: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate.trim())) return 'Awaiting confirmation';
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

export function buildConsultationUrl(params: {
  institutionName?: string;
  institutionType?: AdmissionInstitutionType;
  service?: string;
}): string {
  const qs = new URLSearchParams();
  if (params.institutionName) qs.set('institution', params.institutionName);
  if (params.institutionType) qs.set('institutionType', params.institutionType);
  if (params.service) qs.set('service', params.service);
  const str = qs.toString();
  return str ? `/consultation?${str}` : '/consultation';
}
