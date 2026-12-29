import { useState } from 'react';
import { Card } from '../../components/Card';
import { ShowMore } from '../../components/ShowMore';
import { formatDateTime, formatMrlNo, formatQty } from '../../lib/format';
import { roundQty } from '../../lib/money';
import { joinChanges } from '../../lib/report';
import { ReportPage, type ReportData } from './ReportPage';

const PAGE_SIZE = 100;

export function IssuesPage() {
  return <ReportPage title="Issue history">{(data) => <ChangeTable {...data} />}</ReportPage>;
}

function ChangeTable({ lines, changes }: ReportData) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const rows = joinChanges(lines, changes);
  if (rows.length === 0)
    return <p className="text-sm text-neutral-500">Nothing has been issued yet.</p>;
  return (
    <Card
      title="Changes"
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
                  <td className="font-mono text-xs">{formatMrlNo(line.receipt.mrlNo)}</td>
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
