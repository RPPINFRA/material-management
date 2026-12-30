import type { TourRole } from './progress';

export interface Stop {
  path?: string;
  target: string;
  title: string;
  text: string;
  fallback?: { target: string; text: string };
}

const SEARCH: Stop = {
  target: 'search',
  title: 'Find anything',
  text: 'Search pages, slips, materials and suppliers from here. Ctrl+K opens it from any page.',
};
const PROFILE: Stop = {
  target: 'profile',
  title: 'Your own corner',
  text: 'Switch between light and dark, sign out, or take this tour again.',
};

const ADMIN_STOPS: Stop[] = [
  {
    path: '/admin/accounts',
    target: 'add-site',
    title: 'First, your sites',
    text: 'Type a site such as BHEL. If it has several places, add each one as a subsite, such as Varanasi or Kodarma.',
  },
  {
    path: '/admin/accounts',
    target: 'add-login',
    title: 'Then, your people',
    text: 'Each login opens one site. On their first day, the app shows them how to enter a slip.',
  },
  {
    path: '/admin',
    target: 'filters',
    title: 'Your morning look',
    text: 'Choose a whole site, one subsite or a few dates. Every report follows your choice.',
    fallback: {
      target: 'dock:/admin',
      text: 'The Overview. It fills itself as soon as the first slip is saved.',
    },
  },
  {
    path: '/admin/stock',
    target: 'limit',
    title: 'Set your own limits',
    text: 'Type a quantity here. When the stock of all sites falls under it, the material is marked as low.',
    fallback: {
      target: 'dock:/admin/stock',
      text: 'Stock shows what is left of every material. You can set a limit for each one here.',
    },
  },
  {
    path: '/admin/slips',
    target: 'excel',
    title: 'The report is one press away',
    text: 'This makes the Excel report from the slips you see. Open a slip to print it or save it as a PDF.',
    fallback: {
      target: 'dock:/admin/slips',
      text: 'Every slip of every site. Print one, or turn them all into an Excel report.',
    },
  },
  {
    path: '/admin/issues',
    target: 'dock:/admin/issues',
    title: 'Who changed what',
    text: 'Every issue, correction and cancelled slip, with the name and the time.',
  },
  {
    path: '/admin/backup',
    target: 'backup',
    title: 'Backups that run by themselves',
    text: 'Choose a folder on this computer and how often. The app saves a copy there while it is open.',
    fallback: {
      target: 'dock:/admin/backup',
      text: 'Choose a folder on this computer, and the app saves copies there by itself.',
    },
  },
];

const ADD: Stop = {
  path: '/site',
  target: 'add',
  title: 'Material arrived?',
  text: 'Every delivery starts with this button. Come, we will look at the form together.',
};
const FIRST_NUMBER: Stop = {
  path: '/site/new',
  target: 'mrl',
  title: 'Type the first number',
  text: 'Only the very first MRL number is typed by you. From the next slip on, the app counts for you.',
};
const FORM: Stop[] = [
  {
    path: '/site/new',
    target: 'bill',
    title: 'Copy the bill',
    text: 'Take the numbers from the supplier’s bill. If someone already entered this bill, the app tells you.',
  },
  {
    path: '/site/new',
    target: 'material',
    title: 'Name the material',
    text: 'Type a few letters and choose it from the list. The app remembers its unit, such as Kg or bag.',
  },
  {
    path: '/site/new',
    target: 'received',
    title: 'Type what you counted',
    text: 'Not what the bill says. If less arrived, the slip is marked as short and your office can see it.',
  },
  {
    path: '/site/new',
    target: 'receipt',
    title: 'Compare the total',
    text: 'This receipt adds up while you type, with GST. It should match the total on the bill.',
  },
  {
    path: '/site/new',
    target: 'save',
    title: 'Save the slip',
    text: 'Interrupted halfway? What you typed stays here until you come back and save it.',
  },
];
const WITH_SLIPS: Stop[] = [
  {
    path: '/site',
    target: 'issued',
    title: 'Material used?',
    text: 'Type how much went out in total. The stock goes down by itself.',
  },
  {
    path: '/site',
    target: 'correct',
    title: 'Made a mistake?',
    text: 'Correct the slip or cancel it. The old value stays in its history, so nothing gets lost.',
  },
];
const WITHOUT_SLIPS: Stop = {
  path: '/site',
  target: 'dock:/site',
  title: 'Find your slips here',
  text: 'Open a saved slip to type what was issued, to correct a mistake, or to print it.',
};

export function getStops(role: TourRole, hasSlips: boolean, isWide: boolean): Stop[] {
  const start =
    role === 'admin'
      ? ADMIN_STOPS
      : hasSlips
        ? [ADD, ...FORM, ...WITH_SLIPS]
        : [ADD, FIRST_NUMBER, ...FORM, WITHOUT_SLIPS];
  return [...start, ...(isWide ? [SEARCH] : []), PROFILE];
}
