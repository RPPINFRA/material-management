import { expect, it } from 'vitest';
import { parseTypedDate } from './typedDate';

const NOW = '2026-12-29';

it.each([
  ['29.12.2026', '2026-12-29'],
  ['5/1/26', '2026-01-05'],
  ['5-1-2025', '2025-01-05'],
  ['05,01', '2026-01-05'],
  ['30.12', '2025-12-30'],
  ['29122026', '2026-12-29'],
  ['291226', '2026-12-29'],
  ['2912', '2026-12-29'],
  ['2026-12-05', '2026-12-05'],
  ['5 dec', '2026-12-05'],
  ['5th December 2025', '2025-12-05'],
  ['5dec25', '2025-12-05'],
  ['Dec 5, 2025', '2025-12-05'],
  ['29 feb', '2024-02-29'],
  ['31.01.2027', '2027-01-31'],
  ['Today', NOW],
  ['yesterday', '2026-12-28'],
])('reads %s as %s', (typed, date) => {
  expect(parseTypedDate(typed, NOW)).toBe(date);
});

it.each(['', '29', '31.02.2026', '12.29.2026', '5 mango', '1.1.202', 'soon'])(
  'does not guess a date from "%s"',
  (typed) => {
    expect(parseTypedDate(typed, NOW)).toBeNull();
  },
);
