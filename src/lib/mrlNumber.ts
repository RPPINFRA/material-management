export function nextMrlNo(last: string): string {
  const withYear = /^(.*\d)([/\s_-]+(?:20)?\d\d-(?:20)?\d\d\D*)$/.exec(last);
  const [, body = last, year = ''] = withYear ?? [];
  const parts = /^(.*?)(\d+)(\D*)$/.exec(body);
  if (!parts) return '';
  const [, before = '', digits = '', after = ''] = parts;
  const next = (BigInt(digits) + 1n).toString().padStart(digits.length, '0');
  return before + next + after + year;
}
