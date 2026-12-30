import { expect, it } from 'vitest';
import { backupFileName, isBackupDue } from './backupFolder';

const NOW = Date.parse('2026-12-30T10:00:00Z');
const savedHoursAgo = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();

it('saves again only when the time has passed and something has changed', () => {
  const day = { every: 'day', savedAt: savedHoursAgo(25) } as const;
  expect(isBackupDue(day, true, NOW)).toBe(true);
  expect(isBackupDue(day, false, NOW)).toBe(false);
  expect(isBackupDue({ ...day, savedAt: savedHoursAgo(23) }, true, NOW)).toBe(false);
  expect(isBackupDue({ every: 'hour', savedAt: savedHoursAgo(1) }, true, NOW)).toBe(true);
  expect(isBackupDue({ every: 'week', savedAt: savedHoursAgo(25) }, true, NOW)).toBe(false);
  expect(isBackupDue({ every: 'week', savedAt: '' }, true, NOW)).toBe(true);
});

it('names the file by the time in India', () => {
  expect(backupFileName('2026-12-30T10:00:00.000Z')).toBe(
    'rpp-materials-backup-2026-12-30-1530.json',
  );
});
