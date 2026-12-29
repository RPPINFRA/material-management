interface ShowMoreProps {
  shown: number;
  total: number;
  step: number;
  onMore: (shown: number) => void;
}

export function ShowMore({ shown, total, step, onMore }: ShowMoreProps) {
  if (total <= shown) return null;
  return (
    <button type="button" className="btn justify-self-start" onClick={() => onMore(shown + step)}>
      Show {Math.min(step, total - shown)} more of {total.toLocaleString('en-IN')}
    </button>
  );
}
