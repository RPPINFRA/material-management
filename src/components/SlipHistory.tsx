import type { SlipChange } from '../data/types';
import { formatDateTime } from '../lib/format';

const TITLES = { corrected: 'Corrected', cancelled: 'Cancelled', restored: 'Restored' } as const;

export const describeEntry = ({ kind, byName, at }: SlipChange) =>
  `${TITLES[kind]} by ${byName}, ${formatDateTime(at)}`;

export function ChangeList({ entry }: { entry: SlipChange }) {
  return (
    <>
      {entry.changes.map(({ what, before, after }) => (
        <span key={what + before + after} className="block text-xs text-neutral-600">
          {what}: {before && <span className="text-neutral-500 line-through">{before}</span>}
          {before && after && ' '}
          {after ? (
            <span className="font-medium text-neutral-900">{after}</span>
          ) : (
            !before && 'empty'
          )}
          {before && !after && ' removed'}
        </span>
      ))}
      {entry.reason && (
        <span className="block text-xs text-neutral-600">Reason: {entry.reason}</span>
      )}
    </>
  );
}

export function SlipHistory({ history }: { history: SlipChange[] }) {
  if (history.length === 0) return null;
  return (
    <ul aria-label="Changes to this slip" className="grid gap-3 border-l-2 border-neutral-200 pl-4">
      {[...history].reverse().map((entry) => (
        <li key={entry.id} className="grid gap-0.5">
          <span className="text-xs font-medium">{describeEntry(entry)}</span>
          <ChangeList entry={entry} />
        </li>
      ))}
    </ul>
  );
}
