import { describe, expect, it } from 'vitest';
import { formatDate, formatPaise, today } from './format';
import { cleanGstNo, isValidGstNo } from './gst';
import { materialKey } from './materialKey';
import { gstInPaise, valueInPaise } from './money';
import { nextMrlNo } from './mrlNumber';
import { hashPassword, verifyPassword } from './password';

describe('nextMrlNo', () => {
  it.each([
    ['1', '2'],
    ['MRL-099', 'MRL-100'],
    ['MRL/009/25-26', 'MRL/010/25-26'],
    ['MRL/009/2025-2026', 'MRL/010/2025-2026'],
    ['A12B', 'A13B'],
    ['no digits', ''],
    ['', ''],
  ])('%s is followed by %s', (last, next) => {
    expect(nextMrlNo(last)).toBe(next);
  });
});

describe('materialKey', () => {
  it.each([
    ['MS Pipe 50 x 3 mm', 'ms pipe 50*3mm'],
    ['MS Pipe 50×3 MM', 'M.S. pipe 50 X 3mm'],
    ['½" valve', '1/2 valve'],
  ])('%s and %s are the same material', (a, b) => {
    expect(materialKey(a)).toBe(materialKey(b));
  });

  it.each([
    ['Pipe 1.5', 'Pipe 15'],
    ['Pipe 1 5', 'Pipe 15'],
    ['Pipe 1/2', 'Pipe 12'],
    ['குழாய் 25', 'குழாய் 50'],
  ])('%s and %s are different materials', (a, b) => {
    expect(materialKey(a)).not.toBe(materialKey(b));
  });
});

describe('GST number', () => {
  it('accepts a valid number and ignores spaces and case', () => {
    expect(isValidGstNo(cleanGstNo('27aapfu 0939f1zv'))).toBe(true);
  });

  it.each(['27AAPFU0939F1ZW', '27AAPFUO939F1ZV', '27AAPFU0939F1Z', ''])('rejects "%s"', (gstNo) => {
    expect(isValidGstNo(gstNo)).toBe(false);
  });
});

describe('money', () => {
  it('rounds to the nearest paisa', () => {
    expect(valueInPaise(10, 123.455)).toBe(123455);
    expect(valueInPaise(1, 1.005)).toBe(101);
    expect(valueInPaise(3, 0.1)).toBe(30);
    expect(gstInPaise(123455, 18)).toBe(22222);
  });

  it('is written the Indian way', () => {
    expect(formatPaise(123456789)).toBe('12,34,567.89');
  });
});

describe('dates', () => {
  it('uses the date in India', () => {
    expect(today(new Date('2026-12-27T19:00:00Z'))).toBe('2026-12-28');
    expect(formatDate('2026-12-28')).toBe('28.12.2026');
  });
});

describe('passwords', () => {
  it('accepts only the right password', async () => {
    const stored = await hashPassword('correct horse', 1000);
    expect(stored).not.toContain('correct horse');
    expect(await verifyPassword('correct horse', stored)).toBe(true);
    expect(await verifyPassword('wrong horse', stored)).toBe(false);
  });
});
