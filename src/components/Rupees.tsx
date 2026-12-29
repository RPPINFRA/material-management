import { formatPaise } from '../lib/format';

export function Rupees({ paise }: { paise: number }) {
  const [rupees, rest] = formatPaise(paise).split('.');
  return (
    <>
      ₹{rupees}
      <span className="text-[0.62em] text-soft">.{rest}</span>
    </>
  );
}
