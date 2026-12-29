import { useLiveQuery } from 'dexie-react-hooks';
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { listSites } from '../data/accounts';
import { listReceipts } from '../data/receipts';
import type { Profile } from '../data/types';
import { formatDate, formatMrlNo, formatQty } from '../lib/format';
import {
  filterLines,
  groupBySlip,
  NO_FILTER,
  sumByMaterial,
  sumBySupplier,
  toLines,
} from '../lib/report';
import { SiteIcon, SlipIcon, StockIcon, SupplierIcon } from './icons';
import { SpotlightBar } from './opensource-ui/spotlight-bar';

export interface Command {
  id: string;
  title: string;
  icon: ReactNode;
  run: () => void;
}

interface Result extends Command {
  group: string;
  note?: string;
}

const PER_GROUP = 4;

interface SpotlightProps {
  profile: Profile;
  pages: Command[];
  actions: Command[];
}

export function Spotlight({ profile, pages, actions }: SpotlightProps) {
  const navigate = useNavigate();
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const isAdmin = profile.role === 'admin';
  const siteId = profile.role === 'site' ? profile.site.id : undefined;
  const data = useLiveQuery(async () => {
    if (!isOpen) return undefined;
    const [sites, receipts] = await Promise.all([listSites(), listReceipts(siteId)]);
    return { sites, lines: toLines(receipts, sites) };
  }, [isOpen, siteId]);

  const go = (path: string, params: Record<string, string>) => () =>
    void navigate(`${path}?${new URLSearchParams(params)}`);

  function find(): Result[] {
    const wanted = query.trim().toLowerCase();
    const isMatch = (text: string) => text.toLowerCase().includes(wanted);
    const commands = [
      ...pages.map((page) => ({ ...page, group: 'Pages' })),
      ...actions.map((action) => ({ ...action, group: 'Actions' })),
    ].filter(({ title }) => isMatch(title));
    if (!wanted || !data) return commands;
    const { sites, lines } = data;
    const slipsPath = isAdmin ? '/admin/slips' : '/site';
    const slips = groupBySlip(filterLines(lines, { ...NO_FILTER, words: wanted }))
      .slice(0, PER_GROUP)
      .map((slip) => ({
        id: `slip ${slip.id}`,
        group: 'Slips',
        title: formatMrlNo(slip.receipt.mrlNo),
        note: `${slip.receipt.supplier}, ${slip.siteName}, ${formatDate(slip.receipt.receivedDate)}`,
        icon: <SlipIcon />,
        run: go(slipsPath, {
          words: slip.receipt.mrlNo,
          ...(isAdmin && { site: slip.receipt.siteId }),
        }),
      }));
    const materials = sumByMaterial(lines)
      .filter(({ material }) => isMatch(material))
      .slice(0, PER_GROUP)
      .map(({ key, material, stock, unit }) => ({
        id: `material ${key}`,
        group: 'Materials',
        title: material,
        note: `${formatQty(stock)} ${unit} in stock`,
        icon: <StockIcon />,
        run: go(isAdmin ? '/admin/stock' : '/site', { words: `"${material}"` }),
      }));
    const suppliers = sumBySupplier(lines)
      .filter(({ name }) => isMatch(name))
      .slice(0, PER_GROUP)
      .map(({ key, name, totals }) => ({
        id: `supplier ${key}`,
        group: 'Suppliers',
        title: name,
        note: `${totals.slips} ${totals.slips === 1 ? 'slip' : 'slips'}`,
        icon: <SupplierIcon />,
        run: go(slipsPath, { words: `"${name}"` }),
      }));
    const places = isAdmin
      ? sites
          .filter(({ name }) => isMatch(name))
          .slice(0, PER_GROUP)
          .map(({ id, name, place }) => ({
            id: `site ${id}`,
            group: 'Sites',
            title: name,
            note: place,
            icon: <SiteIcon />,
            run: go('/admin', { site: id }),
          }))
      : [];
    return [...commands, ...materials, ...places, ...suppliers, ...slips];
  }

  const results = find();
  const chosen = Math.min(active, results.length - 1);

  const changeOpen = (next: boolean) => {
    setIsOpen(next);
    setQuery('');
    setActive(0);
  };
  const run = (result: Result | undefined) => {
    if (!result) return;
    changeOpen(false);
    result.run();
  };
  const move = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!step || results.length === 0) return;
    event.preventDefault();
    const next = (chosen + step + results.length) % results.length;
    setActive(next);
    document.getElementById(`${listId}${next}`)?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <SpotlightBar
      className="shrink-0"
      open={isOpen}
      onOpenChange={changeOpen}
      value={query}
      onValueChange={(next) => {
        setQuery(next);
        setActive(0);
      }}
      onSubmit={() => run(results[chosen])}
      onKeyDown={move}
      placeholder="Find a page, slip, material or supplier"
      triggerLabel="Find anything (Ctrl+K)"
      title={isOpen ? undefined : 'Find anything (Ctrl+K)'}
      triggerSize={46}
      barWidth={400}
      inputProps={{
        role: 'combobox',
        'aria-label': 'Find anything',
        'aria-expanded': isOpen,
        'aria-controls': listId,
        ...(results.length > 0 && { 'aria-activedescendant': `${listId}${chosen}` }),
      }}
    >
      <div
        id={listId}
        role="listbox"
        aria-label="Results"
        className="max-h-[min(28rem,60vh)] overflow-y-auto rounded-[22px] bg-white p-2 shadow-[0_28px_60px_-20px_rgba(15,23,42,0.4),0_2px_8px_rgba(15,23,42,0.08)]"
      >
        {results.length === 0 && (
          <p className="px-3 py-4 text-sm text-neutral-500">Nothing found for “{query.trim()}”.</p>
        )}
        {results.map((result, index) => (
          <div key={result.id} role="presentation">
            {result.group !== results[index - 1]?.group && (
              <p className="px-3 pt-2.5 pb-1 text-xs font-medium text-neutral-500">
                {result.group}
              </p>
            )}
            <button
              id={`${listId}${index}`}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={index === chosen}
              onPointerMove={() => setActive(index)}
              onClick={() => run(result)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-[14px] px-3 py-2 text-left ${index === chosen ? 'bg-neutral-100' : ''}`}
            >
              <span className="text-neutral-600">{result.icon}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{result.title}</span>
              {result.note && (
                <span className="max-w-[55%] truncate text-xs text-neutral-500">{result.note}</span>
              )}
            </button>
          </div>
        ))}
      </div>
    </SpotlightBar>
  );
}
