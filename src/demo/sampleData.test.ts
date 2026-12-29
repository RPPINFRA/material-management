import { expect, it } from 'vitest';
import { BACKUP_APP, BACKUP_FORMAT, parseBackup } from '../data/backupFormat';
import { findShortages, sumByMonth, toLines } from '../lib/report';
import { createSampleData } from './sampleData';

const now = new Date('2026-12-29T06:00:00.000Z');

it('makes data that the app itself accepts', () => {
  const sample = createSampleData(now);
  const file = { app: BACKUP_APP, format: BACKUP_FORMAT, madeAt: now.toISOString(), ...sample };
  expect(parseBackup(JSON.stringify(file)).receipts).toHaveLength(72);
});

it('has something to show in every report', () => {
  const { sites, receipts, issueLog } = createSampleData(now);
  const lines = toLines(receipts, sites);
  expect(findShortages(lines).length).toBeGreaterThan(2);
  expect(sumByMonth(lines, issueLog).length).toBeGreaterThan(6);
  expect(issueLog.every((change) => change.at <= now.toISOString())).toBe(true);
});

it('is the same every time', () => {
  expect(createSampleData(now)).toEqual(createSampleData(now));
});
