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

export const formatPaise = (paise: number) => money.format(paise / 100);
export const formatRate = (rupees: number) => money.format(rupees);
export const formatQty = (value: number) => quantity.format(value);
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

/** "2026-12-28" as "28.12.2026" */
export const formatDate = (date: string) => date.split('-').reverse().join('.');

/** Today in India, as "2026-12-28" */
export const today = (now = new Date()) => isoDate.format(now);

/** "12" as "MRL 12". Numbers that already start with MRL stay as they are. */
export const formatMrlNo = (mrlNo: string) => (/^mrl/i.test(mrlNo) ? mrlNo : `MRL ${mrlNo}`);

export const countSlips = (count: number) =>
  `${formatQty(count)} ${count === 1 ? 'slip' : 'slips'}`;

const shortMoney = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });

/** For chart axes: 1,50,000 rupees as "1.5 lakh". */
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

/** "2026-12" as "Dec 2026" */
export const formatMonth = (month: string) => monthName.format(new Date(`${month}-01T00:00:00Z`));
