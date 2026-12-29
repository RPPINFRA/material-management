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
    path: '/admin',
    target: 'filters',
    title: 'Start your day here',
    text: 'The Overview adds up every site. Choose sites or dates, and every report follows your choice.',
    fallback: {
      target: 'dock:/admin',
      text: 'This is the Overview. Your totals appear here after the first slip.',
    },
  },
  {
    path: '/admin/stock',
    target: 'limit',
    title: 'Never run out',
    text: 'Type a quantity here. The app marks the material as low when its stock falls under it.',
    fallback: {
      target: 'dock:/admin/stock',
      text: 'Stock shows what is left of every material, and which ones are running low.',
    },
  },
  {
    path: '/admin/slips',
    target: 'excel',
    title: 'Hand in a finished report',
    text: 'Download every slip as an Excel report with totals and a chart. Open a slip to print it or save it as a PDF.',
    fallback: {
      target: 'dock:/admin/slips',
      text: 'Every slip is listed here. Print one, or download them all as an Excel report.',
    },
  },
  {
    path: '/admin/issues',
    target: 'dock:/admin/issues',
    title: 'See who changed what',
    text: 'History keeps every issue, correction and cancelled slip, with a name and a time.',
  },
  {
    path: '/admin/accounts',
    target: 'add-site',
    title: 'Add your sites and people',
    text: 'Add a site first, then a login for the people who enter its slips.',
    fallback: {
      target: 'dock:/admin/accounts',
      text: 'Add a site first, then a login for the people who enter its slips.',
    },
  },
  {
    path: '/admin/backup',
    target: 'backup',
    title: 'Save a backup every week',
    text: 'The slips are only on this device. The backup file keeps them safe and brings other sites here.',
    fallback: {
      target: 'dock:/admin/backup',
      text: 'The slips are only on this device. A backup file keeps them safe.',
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
