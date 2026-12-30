import { expect, it } from 'vitest';
import { groupByMainSite, joinSiteName, splitSiteName } from './siteName';

it('joins and splits a site and its subsite', () => {
  expect(joinSiteName(' BHEL ', ' Varanasi  East ')).toBe('BHEL (Varanasi East)');
  expect(joinSiteName('NWS', ' ')).toBe('NWS');
  expect(splitSiteName('BHEL (Varanasi)')).toEqual({ main: 'BHEL', sub: 'Varanasi' });
  expect(splitSiteName('NWS')).toEqual({ main: 'NWS', sub: '' });
});

it('puts the subsites of one site together, whatever the capitals', () => {
  const sites = ['NWS (Phase 2)', 'bhel (Kodarma)', 'AWS', 'BHEL (Varanasi)', 'NWS'];
  const groups = groupByMainSite(sites.map((name) => ({ name })));
  expect(groups.map(({ main, sites: group }) => [main, group.map(({ sub }) => sub)])).toEqual([
    ['AWS', ['']],
    ['bhel', ['Kodarma', 'Varanasi']],
    ['NWS', ['', 'Phase 2']],
  ]);
});
