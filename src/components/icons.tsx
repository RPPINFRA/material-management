import type { ReactNode } from 'react';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const OverviewIcon = () => (
  <Icon>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </Icon>
);
export const StockIcon = () => (
  <Icon>
    <path d="m12 3 8.5 4.5v9L12 21l-8.5-4.500v-9L12 3Z" fill="currentColor" fillOpacity="0.14" />
    <path d="M3.5 7.5 12 12l8.5-4.500M12 12v9" />
  </Icon>
);
export const SlipIcon = () => (
  <Icon>
    <path
      d="M5 3.5 7.3 5l2.4-1.500L12 5l2.3-1.500L16.7 5 19 3.500v17L16.7 19l-2.4 1.500L12 19l-2.3 1.500L7.3 19 5 20.500v-17Z"
      fill="currentColor"
      fillOpacity="0.14"
    />
    <path d="M9 10h6M9 14h4" />
  </Icon>
);
export const HistoryIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.14" />
    <path d="M12 7.500V12l3 2" />
  </Icon>
);
export const LoginsIcon = () => (
  <Icon>
    <circle cx="9" cy="8" r="3.5" fill="currentColor" fillOpacity="0.14" />
    <path d="M2.5 20c.5-3.5 3-5.5 6.5-5.500s6 2 6.5 5.500M16 4.800a3.5 3.5 0 0 1 0 6.400M18 14.800c2 .7 3.2 2.5 3.5 5.2" />
  </Icon>
);
export const BackupIcon = () => (
  <Icon>
    <path
      d="M4 8h16v11a1.5 1.5 0 0 1-1.5 1.500h-13A1.5 1.5 0 0 1 4 19V8Z"
      fill="currentColor"
      fillOpacity="0.14"
    />
    <path d="M3 4h18v4H3zM12 11.500v5M9.5 14l2.5 2.5 2.5-2.5" />
  </Icon>
);
export const AddIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.14" />
    <path d="M12 8.500v7M8.5 12h7" />
  </Icon>
);
export const ChevronIcon = ({ isOpen }: { isOpen: boolean }) => (
  <span className={`transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`}>
    <Icon>
      <path d="m9.5 6 6 6-6 6" />
    </Icon>
  </span>
);
export const CalendarIcon = () => (
  <Icon>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="currentColor" fillOpacity="0.14" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Icon>
);

export const ThemeIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 3.5a8.5 8.5 0 0 1 0 17v-17Z" fill="currentColor" />
  </Icon>
);
export const SignOutIcon = () => (
  <Icon>
    <path d="M10 4H6.500A2.5 2.5 0 0 0 4 6.500v11A2.5 2.5 0 0 0 6.5 20H10M15 8l4 4-4 4M19 12H9.5" />
  </Icon>
);

export const SiteIcon = () => (
  <Icon>
    <path
      d="M12 21s7-5.6 7-11a7 7 0 0 0-14 0c0 5.4 7 11 7 11Z"
      fill="currentColor"
      fillOpacity="0.14"
    />
    <circle cx="12" cy="10" r="2.5" />
  </Icon>
);

export const SupplierIcon = () => (
  <Icon>
    <path d="M2.5 6h11v10h-11z" fill="currentColor" fillOpacity="0.14" />
    <path d="M13.5 9.5h4l4 3.5v3h-8M2.5 6h11v10h-11z" />
    <circle cx="7" cy="17.5" r="2" />
    <circle cx="17" cy="17.5" r="2" />
  </Icon>
);

export const TourIcon = () => (
  <Icon>
    <circle cx="10" cy="10" r="7.5" fill="currentColor" fillOpacity="0.14" stroke="none" />
    <circle cx="10" cy="10" r="7.5" />
    <path d="m13 7-1.7 4.3L7 13l1.7-4.3z" />
  </Icon>
);
