export function SteelRing({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`steel-ring pointer-events-none aspect-square rounded-full ${className}`}
    />
  );
}
