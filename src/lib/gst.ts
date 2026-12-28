const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const cleanGstNo = (text: string) => text.toUpperCase().replace(/\s/g, '');

/** Checks the format of a GST number and its last character, which is a check digit. */
export function isValidGstNo(gstNo: string): boolean {
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(gstNo)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const product = DIGITS.indexOf(gstNo.charAt(i)) * (i % 2 ? 2 : 1);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return DIGITS.charAt((36 - (sum % 36)) % 36) === gstNo.charAt(14);
}
