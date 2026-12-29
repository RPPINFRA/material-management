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

export const STOPS: Record<TourRole, Stop[]> = {
  admin: [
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
    SEARCH,
    PROFILE,
  ],
  site: [
    {
      path: '/site',
      target: 'add',
      title: 'Material arrived?',
      text: 'Press this and type what is on the bill. The receipt beside the form adds up as you go.',
    },
    {
      path: '/site',
      target: 'issued',
      title: 'Material used?',
      text: 'Type how much was issued. The stock goes down by itself.',
    },
    {
      path: '/site',
      target: 'correct',
      title: 'Made a mistake?',
      text: 'Correct the slip or cancel it. The old value stays in its history.',
    },
    SEARCH,
    PROFILE,
  ],
};
