import type { ReactNode } from 'react';

interface CardProps {
  title: string;
  note?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}

export function Card({ title, note, action, children }: CardProps) {
  return (
    <section className="surface min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5">
        <div>
          <h2>{title}</h2>
          {note && <p className="mt-0.5 text-xs text-neutral-500">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
