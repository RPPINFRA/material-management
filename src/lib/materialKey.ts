export function materialKey(name: string): string {
  return name
    .normalize('NFKC')
    .toLowerCase()
    .replaceAll('⁄', '/')
    .replaceAll('×', '*')
    .replace(/(?<=[\p{Nd}a-z"])\s+x\s*(?=\p{Nd})|(?<=\p{Nd})x(?=\p{Nd})|(?<=mm)x(?=\p{Nd})/gu, '*')
    .replace(/(?<=\p{Nd})[\s-]+(?=\p{Nd})/gu, '_')
    .replace(/(?<!\p{Nd})[/.]|[/.](?!\p{Nd})/gu, '')
    .replace(/[^*/._\p{L}\p{M}\p{N}]/gu, '');
}
