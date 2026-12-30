export function splitSiteName(name: string): { main: string; sub: string } {
  const parts = /^(.+?) \((.+)\)$/.exec(name);
  return parts ? { main: parts[1]!, sub: parts[2]! } : { main: name, sub: '' };
}

const clean = (text: string) => text.trim().replace(/\s+/g, ' ');

export function joinSiteName(main: string, sub: string): string {
  return clean(sub) ? `${clean(main)} (${clean(sub)})` : clean(main);
}

export function groupByMainSite<T extends { name: string }>(sites: T[]) {
  const groups = Map.groupBy(sites, ({ name }) => splitSiteName(name).main.toLowerCase());
  return [...groups.values()]
    .map((group) => ({
      main: splitSiteName(group[0]!.name).main,
      sites: group
        .map((site) => ({ site, sub: splitSiteName(site.name).sub }))
        .sort((a, b) => a.sub.localeCompare(b.sub)),
    }))
    .sort((a, b) => a.main.localeCompare(b.main));
}
