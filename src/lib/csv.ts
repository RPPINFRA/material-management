type Cell = string | number;

function toCell(value: Cell): string {
  if (typeof value === 'number') return String(value);
  // Spreadsheets run text that starts like this as a formula, so it is marked as text.
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** A CSV file that Excel opens with the right characters, including Tamil and ₹. */
export const toCsv = (rows: Cell[][]) =>
  `\uFEFF${rows.map((row) => row.map(toCell).join(',')).join('\r\n')}\r\n`;
