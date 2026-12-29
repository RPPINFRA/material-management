const TIME_ZONE = 'Asia/Kolkata';

const money = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const quantity = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 });
const isoDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const dateTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  dateStyle: 'medium',
  timeStyle: 'short',
});

const wholeRupees = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

export const formatWholeRupees = (paise: number) => wholeRupees.format(paise / 100);
export const formatPaise = (paise: number) => money.format(paise / 100);
export const formatRate = (rupees: number) => money.format(rupees);
export const formatQty = (value: number) => quantity.format(value);
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

export const formatDate = (date: string) => date.split('-').reverse().join('.');

export const today = (now = new Date()) => isoDate.format(now);

export const formatMrlNo = (mrlNo: string) => (/^mrl/i.test(mrlNo) ? mrlNo : `MRL ${mrlNo}`);

export const countSlips = (count: number) =>
  `${formatQty(count)} ${count === 1 ? 'slip' : 'slips'}`;

const shortMoney = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });

export function formatShortPaise(paise: number): string {
  const rupees = paise / 100;
  if (rupees >= 1e7) return `${shortMoney.format(rupees / 1e7)} crore`;
  if (rupees >= 1e5) return `${shortMoney.format(rupees / 1e5)} lakh`;
  return shortMoney.format(rupees);
}

const monthName = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  month: 'short',
  year: 'numeric',
});

export const formatMonth = (month: string) => monthName.format(new Date(`${month}-01T00:00:00Z`));

export function describeDates(from: string, to: string): string {
  if (from && to)
    return from === to ? formatDate(from) : `${formatDate(from)} to ${formatDate(to)}`;
  if (from) return `From ${formatDate(from)}`;
  return to ? `Until ${formatDate(to)}` : 'Any date';
}
