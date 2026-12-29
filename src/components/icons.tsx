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
    <path d="m12 3 8.5 4.5v9L12 21l-8.500-4.500v-9L12 3Z" fill="currentColor" fillOpacity="0.14" />
    <path d="M3.500 7.500 12 12l8.500-4.500M12 12v9" />
  </Icon>
);
export const SlipIcon = () => (
  <Icon>
    <path
      d="M5 3.500 7.300 5l2.400-1.500L12 5l2.300-1.500L16.700 5 19 3.500v17L16.700 19l-2.400 1.500L12 19l-2.300 1.500L7.300 19 5 20.500v-17Z"
      fill="currentColor"
      fillOpacity="0.14"
    />
    <path d="M9 10h6M9 14h4" />
  </Icon>
);
export const HistoryIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.500" fill="currentColor" fillOpacity="0.14" />
    <path d="M12 7.500V12l3 2" />
  </Icon>
);
export const LoginsIcon = () => (
  <Icon>
    <circle cx="9" cy="8" r="3.500" fill="currentColor" fillOpacity="0.14" />
    <path d="M2.500 20c.5-3.500 3-5.500 6.500-5.500s6 2 6.500 5.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.800c2 .7 3.200 2.500 3.500 5.200" />
  </Icon>
);
export const BackupIcon = () => (
  <Icon>
    <path
      d="M4 8h16v11a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19V8Z"
      fill="currentColor"
      fillOpacity="0.14"
    />
    <path d="M3 4h18v4H3zM12 11.500v5M9.500 14l2.500 2.500 2.500-2.500" />
  </Icon>
);
export const AddIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.500" fill="currentColor" fillOpacity="0.14" />
    <path d="M12 8.500v7M8.500 12h7" />
  </Icon>
);
export const ChevronIcon = ({ isOpen }: { isOpen: boolean }) => (
  <span className={`transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`}>
    <Icon>
      <path d="m9.500 6 6 6-6 6" />
    </Icon>
  </span>
);
export const CalendarIcon = () => (
  <Icon>
    <rect
      x="3.500"
      y="5"
      width="17"
      height="15.500"
      rx="3"
      fill="currentColor"
      fillOpacity="0.14"
    />
    <path d="M3.500 10h17M8 3v4M16 3v4" />
  </Icon>
);
