const thousandths = (value: number) => BigInt(Math.round(value * 1000));

export const roundQty = (value: number) => Math.round(value * 1000) / 1000;

export const valueInPaise = (qty: number, rate: number) =>
  Number((thousandths(qty) * thousandths(rate) + 5_000n) / 10_000n);

export const gstInPaise = (paise: number, percent: number) =>
  Number((BigInt(paise) * thousandths(percent) + 50_000n) / 100_000n);
