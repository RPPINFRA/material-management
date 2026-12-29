import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Fragment, useCallback, useState, type ReactNode } from 'react';
import { formatDate, formatMrlNo, formatPaise, formatQty } from '../lib/format';
import { sumLines, type Line, type Slip } from '../lib/report';
import { Card } from './Card';
import { ChevronIcon } from './icons';
import { SegmentTabs } from './opensource-ui/segment-tabs';
import { PrintSlip } from './PrintSlip';
import { ShowMore } from './ShowMore';
import { SlipHistory } from './SlipHistory';
import { SlipReceipt } from './SlipReceipt';
import { StatusBadge } from './StatusBadge';

const PAGE_SIZE = 50;
const TABS = ['All', 'In stock', 'Partly issued', 'Used up', 'Short', 'Cancelled'] as const;
type Tab = (typeof TABS)[number];

const matches = (slip: Slip, tab: Tab) =>
  tab === 'All' || (tab === 'Short' ? slip.isShort : slip.status === tab);

interface SlipsTableProps {
  slips: Slip[];
  cancelled: Slip[];
  action?: ReactNode;
  showSite?: boolean;
  renderIssued?: (line: Line) => ReactNode;
  renderActions?: (slip: Slip) => ReactNode;
}

export function SlipsTable({
  slips,
  cancelled,
  action,
  showSite = false,
  renderIssued,
  renderActions,
}: SlipsTableProps) {
  const [tab, setTab] = useState<Tab>('All');
  const [shown, setShown] = useState(PAGE_SIZE);
  const [openIds, setOpenIds] = useState(() => new Set(slips.slice(0, 1).map(({ id }) => id)));
  const [printing, setPrinting] = useState<Slip>();
  const stopPrinting = useCallback(() => setPrinting(undefined), []);
  const slipsOf = (wanted: Tab) =>
    wanted === 'Cancelled' ? cancelled : slips.filter((slip) => matches(slip, wanted));
  const found = slipsOf(tab);
  const total = sumLines(found.flatMap((slip) => slip.lines)).total;

  const toggle = (id: string) => {
    const next = new Set(openIds);
    if (!next.delete(id)) next.add(id);
    setOpenIds(next);
  };

  return (
    <Card
      title="Received material"
      note={
        <>
          {found.length} {found.length === 1 ? 'slip' : 'slips'},{' '}
          <span className="figures text-neutral-700">₹{formatPaise(total)}</span> with GST
        </>
      }
      action={
        <div className="flex max-w-full flex-wrap items-center gap-2">
          <SegmentTabs
            label="Show slips"
            value={tab}
            onChange={setTab}
            options={TABS.filter(
              (value) => value !== 'Cancelled' || value === tab || cancelled.length > 0,
            ).map((value) => ({ value, count: slipsOf(value).length }))}
          />
          {action}
        </div>
      }
    >
      <table className="table">
        <thead>
          <tr>
            <th className="w-9">
              <span className="sr-only">Open</span>
            </th>
            <th>Slip</th>
            <th className="max-md:hidden">Supplier</th>
            {showSite && <th className="max-md:hidden">Site</th>}
            <th>Status</th>
            <th className="text-right">Total ₹</th>
          </tr>
        </thead>
        <tbody>
          {found.slice(0, shown).map((slip) => (
            <SlipRow
              key={slip.id}
              slip={slip}
              showSite={showSite}
              isOpen={openIds.has(slip.id)}
              onToggle={() => toggle(slip.id)}
              renderIssued={slip.receipt.cancelled ? undefined : renderIssued}
              actions={
                <>
                  <button type="button" className="btn" onClick={() => setPrinting(slip)}>
                    Print or save PDF
                  </button>
                  {renderActions?.(slip)}
                </>
              }
            />
          ))}
        </tbody>
      </table>
      {found.length === 0 && <p className="py-6 text-sm text-neutral-500">No slip like this.</p>}
      {printing && <PrintSlip slip={printing} onDone={stopPrinting} />}
      <div className="pt-4">
        <ShowMore shown={shown} total={found.length} step={PAGE_SIZE} onMore={setShown} />
      </div>
    </Card>
  );
}

interface SlipRowProps {
  slip: Slip;
  showSite: boolean;
  isOpen: boolean;
  onToggle: () => void;
  renderIssued: ((line: Line) => ReactNode) | undefined;
  actions: ReactNode;
}

function SlipRow({ slip, showSite, isOpen, onToggle, renderIssued, actions }: SlipRowProps) {
  const isStill = Boolean(useReducedMotion());
  const { receipt } = slip;
  const name = formatMrlNo(receipt.mrlNo);
  return (
    <Fragment>
      <tr
        className={`cursor-pointer transition-colors ${isOpen ? 'bg-neutral-50/90' : 'hover:bg-neutral-50/80'}`}
        onClick={onToggle}
      >
        <td className="pr-0!">
          <button
            type="button"
            aria-expanded={isOpen}
            aria-label={`Details of ${name}`}
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-200/60"
            onClick={(event) => {
              event.stopPropagation();
              onToggle();
            }}
          >
            <ChevronIcon isOpen={isOpen} />
          </button>
        </td>
        <td>
          <span className="block figures text-xs font-medium">{name}</span>
          <span className="block text-xs text-neutral-500">{formatDate(receipt.receivedDate)}</span>
        </td>
        <td className="font-medium whitespace-normal! max-md:hidden">{receipt.supplier}</td>
        {showSite && <td className="text-neutral-600 max-md:hidden">{slip.siteName}</td>}
        <td>
          <span className="flex flex-wrap gap-1">
            <StatusBadge>{receipt.cancelled ? 'Cancelled' : slip.status}</StatusBadge>
            {slip.isShort && !receipt.cancelled && <StatusBadge>Short</StatusBadge>}
          </span>
        </td>
        <td className="num font-semibold!">{formatPaise(slip.totals.total)}</td>
      </tr>
      <AnimatePresence initial={false}>
        {isOpen && (
          <tr className="bg-neutral-50/60">
            <td colSpan={showSite ? 6 : 5} className="p-0! whitespace-normal!">
              <motion.div
                initial={isStill ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={isStill ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="grid gap-6 px-3 py-4 md:grid-cols-[1fr_auto] md:px-4">
                  <div className="grid min-w-0 content-start gap-5">
                    <SlipLines lines={slip.lines} renderIssued={renderIssued} />
                    <SlipFacts slip={slip} />
                    <SlipHistory history={receipt.history} />
                    <div className="flex flex-wrap items-center gap-2">{actions}</div>
                  </div>
                  <SlipReceipt slip={slip} className="mx-auto w-72" />
                </div>
              </motion.div>
            </td>
          </tr>
        )}
      </AnimatePresence>
    </Fragment>
  );
}

function SlipFacts({ slip: { receipt, lines } }: { slip: Slip }) {
  const facts = [
    ['Place', receipt.place],
    ['Transport', receipt.transport],
    ['Unloading site', receipt.unloading],
    ['Bill date', formatDate(receipt.billDate)],
    ['Purchase order date', formatDate(receipt.poDate)],
    ['Supplier GST number', receipt.supplierGst],
    ...lines.flatMap(({ item }) => {
      const suffix = lines.length > 1 ? `, ${item.material}` : '';
      return [
        [`Test certificate${suffix}`, item.tcNo],
        [`Remarks${suffix}`, item.remarks],
      ];
    }),
  ].filter(([, value]) => value);
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-1 text-xs xl:grid-cols-3">
      {facts.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-neutral-500">{label}</dt>
          <dd className="mt-0.5 font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function SlipLines({
  lines,
  renderIssued,
}: {
  lines: Line[];
  renderIssued: ((line: Line) => ReactNode) | undefined;
}) {
  return (
    <ul className="grid content-start gap-2">
      {lines.map((line) => {
        const { item, stock } = line;
        const missing = item.billQty - item.received;
        return (
          <li key={item.id} className="rounded-[12px] bg-white p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-body font-medium">{item.material}</span>
              {missing > 0 && (
                <span className="flag text-xs font-semibold">
                  {formatQty(missing)} {item.unit} less than billed
                </span>
              )}
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-3 text-xs">
              <div>
                <dt className="text-neutral-500">Received</dt>
                <dd className="mt-1 figures text-body">
                  {formatQty(item.received)} {item.unit}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Issued</dt>
                <dd className="mt-1 figures text-body">
                  {renderIssued ? renderIssued(line) : formatQty(item.issued)}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Stock</dt>
                <dd className="mt-1 figures text-body font-semibold">{formatQty(stock)}</dd>
              </div>
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
