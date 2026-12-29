import { today } from './format';

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];
const GAP = '[-/.,\\s]';
const YEAR = '(\\d{4}|\\d{2})';
const YEAR_FIRST = new RegExp(`^(\\d{4})${GAP}(\\d{1,2})${GAP}(\\d{1,2})$`);
const NUMBERS = new RegExp(`^(\\d{1,2})${GAP}+(\\d{1,2})(?:${GAP}+${YEAR})?$`);
const RUN_TOGETHER = /^(\d{2})(\d{2})(\d{4}|\d{2})?$/;
const DAY_THEN_NAME = new RegExp(
  `^(\\d{1,2})(?:st|nd|rd|th)?${GAP}*([a-z]{3,9})(?:${GAP}*${YEAR})?$`,
);
const NAME_THEN_DAY = new RegExp(
  `^([a-z]{3,9})${GAP}*(\\d{1,2})(?:st|nd|rd|th)?(?:${GAP}+${YEAR})?$`,
);

function toIso(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  const isReal = date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return isReal ? date.toISOString().slice(0, 10) : null;
}

function latest(month: number, day: number, now: string): string | null {
  const thisYear = Number(now.slice(0, 4));
  for (let year = thisYear; year > thisYear - 9; year--) {
    const date = toIso(year, month, day);
    if (date && date <= now) return date;
  }
  return null;
}

function build(day: string, month: number, year: string | undefined, now: string) {
  if (!year) return latest(month, Number(day), now);
  return toIso(year.length === 2 ? 2000 + Number(year) : Number(year), month, Number(day));
}

export function parseTypedDate(typed: string, now = today()): string | null {
  const text = typed.trim().toLowerCase();
  if (text === 'today') return now;
  if (text === 'yesterday') {
    const date = new Date(`${now}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - 1);
    return date.toISOString().slice(0, 10);
  }
  const iso = YEAR_FIRST.exec(text);
  if (iso) return toIso(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const numbers = NUMBERS.exec(text) ?? RUN_TOGETHER.exec(text);
  if (numbers) return build(numbers[1]!, Number(numbers[2]), numbers[3], now);
  const dayFirst = DAY_THEN_NAME.exec(text);
  const nameFirst = NAME_THEN_DAY.exec(text);
  const name = dayFirst?.[2] ?? nameFirst?.[1];
  const day = dayFirst?.[1] ?? nameFirst?.[2];
  const month = name ? MONTHS.findIndex((full) => full.startsWith(name)) + 1 : 0;
  return day && month ? build(day, month, dayFirst?.[3] ?? nameFirst?.[3], now) : null;
}
