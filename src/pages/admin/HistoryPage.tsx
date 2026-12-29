import { useState } from 'react';
import { Card } from '../../components/Card';
import { ShowMore } from '../../components/ShowMore';
import { ChangeList, describeEntry } from '../../components/SlipHistory';
import { formatDateTime, formatMrlNo, formatQty } from '../../lib/format';
import { roundQty } from '../../lib/money';
import { joinChanges, listCorrections } from '../../lib/report';
import { ReportPage, type ReportData } from './ReportPage';

const PAGE_SIZE = 100;

export function HistoryPage() {
  return (
    <ReportPage title="History" showsCancelled>
      {(data) => (
        <>
          <ChangeTable {...data} />
          <Corrections {...data} />
        </>
      )}
    </ReportPage>
  );
}

function Corrections({ lines, cancelled }: ReportData) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const rows = listCorrections([...lines, ...cancelled]);
  return (
    <Card
      title="Corrections and cancelled slips"
      note={
        rows.length > 0
          ? 'What was changed on a saved slip, by whom and why.'
          : 'No saved slip has been changed.'
      }
    >
      {rows.length > 0 && (
        <ul className="divide-y divide-neutral-100 border-y border-neutral-100">
          {rows.slice(0, shown).map(({ slip, entry }) => (
            <li
              key={entry.id}
              className="grid gap-x-6 gap-y-1 py-3.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]"
            >
              <span>
                <span className="block text-body font-medium">
                  {formatMrlNo(slip.receipt.mrlNo)}, {slip.siteName}
                </span>
                <span className="block text-xs text-neutral-500">{describeEntry(entry)}</span>
              </span>
              <span>
                <ChangeList entry={entry} />
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="pt-4">
        <ShowMore shown={shown} total={rows.length} step={PAGE_SIZE} onMore={setShown} />
      </div>
    </Card>
  );
}

function ChangeTable({ lines, changes }: ReportData) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const rows = joinChanges(lines, changes);
  if (rows.length === 0)
    return <p className="text-sm text-neutral-500">Nothing has been issued yet.</p>;
  return (
    <Card
      title="Issued quantities"
      note="Every change of an issued quantity. A change with a minus is a correction or a return."
    >
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>When</th>
              <th>Site</th>
              <th>Material</th>
              <th>MRL number</th>
              <th className="text-right">Change</th>
              <th className="text-right">Issued in total</th>
              <th>By</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, shown).map(({ change, line }) => {
              const difference = roundQty(change.newQty - change.oldQty);
              return (
                <tr key={change.id}>
                  <td>{formatDateTime(change.at)}</td>
                  <td>{line.siteName}</td>
                  <td className="min-w-40 font-medium whitespace-normal!">{line.item.material}</td>
                  <td className="figures text-xs">{formatMrlNo(line.receipt.mrlNo)}</td>
                  <td className="num font-semibold!">
                    {difference > 0 ? '+' : '−'}
                    {formatQty(Math.abs(difference))} {line.item.unit}
                  </td>
                  <td className="num">
                    {formatQty(change.newQty)} of {formatQty(line.item.received)}
                  </td>
                  <td>{change.byName}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="pt-4">
        <ShowMore shown={shown} total={rows.length} step={PAGE_SIZE} onMore={setShown} />
      </div>
    </Card>
  );
}
