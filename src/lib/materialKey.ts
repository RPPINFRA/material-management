/**
 * Spelling variants of one material share a key, so "ms pipe 50*3mm" and "MS Pipe 50 x 3 mm"
 * are the same material. Sizes stay distinct: "1/2", "1.5" and "1 5" all give different keys.
 */
export function materialKey(name: string): string {
  return (
    name
      .normalize('NFKC')
      .toLowerCase()
      .replaceAll('⁄', '/')
      .replaceAll('×', '*')
      // An "x" between sizes is a multiplication sign.
      .replace(
        /(?<=[\p{Nd}a-z"])\s+x\s*(?=\p{Nd})|(?<=\p{Nd})x(?=\p{Nd})|(?<=mm)x(?=\p{Nd})/gu,
        '*',
      )
      // Keep two numbers that stand next to each other apart.
      .replace(/(?<=\p{Nd})[\s-]+(?=\p{Nd})/gu, '_')
      // A slash or point only matters between digits.
      .replace(/(?<!\p{Nd})[/.]|[/.](?!\p{Nd})/gu, '')
      .replace(/[^*/._\p{L}\p{M}\p{N}]/gu, '')
  );
}
