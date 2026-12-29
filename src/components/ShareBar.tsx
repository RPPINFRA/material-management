export function ShareBar({ percent }: { percent: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="h-2 w-24 overflow-hidden rounded-full bg-line">
        <span className="block h-full rounded-full bg-stock" style={{ width: `${percent}%` }} />
      </span>
      {percent}%
    </span>
  );
}
