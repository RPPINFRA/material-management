const STYLES: Record<string, string> = {
  'In stock': 'bg-emerald-50 text-emerald-700',
  'Partly issued': 'bg-amber-50 text-amber-800',
  Low: 'bg-rose-50 text-rose-700',
  'Used up': 'bg-neutral-100 text-neutral-600',
  Short: 'bg-rose-50 text-rose-700',
  Administrator: 'bg-neutral-900 text-white',
  'Site login': 'bg-blue-50 text-blue-700',
};

export function StatusBadge({ children }: { children: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${STYLES[children] ?? ''}`}
    >
      {children}
    </span>
  );
}
