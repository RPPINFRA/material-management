/** A small bar for a percentage, with the number beside it. */
export function ShareBar({ percent }: { percent: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="h-2 w-24 overflow-hidden rounded-sm bg-line">
        <span className="block h-full bg-received" style={{ width: `${percent}%` }} />
      </span>
      {percent}%
    </span>
  );
}
