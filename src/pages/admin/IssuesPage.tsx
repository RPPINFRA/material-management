import { useState } from 'react';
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
  if (rows.length === 0) return <p className="text-soft">Nothing has been issued yet.</p>;
  return (
    <>
      <p className="max-w-prose text-soft">
        Every change of an issued quantity. A change with a minus is a correction or a return.
      </p>
      <div className="table-box">
        <table className="table">
          <thead>
            <tr>
              <th>When</th>
              <th>Site</th>
              <th>Material</th>
              <th>MRL number</th>
              <th className="num">Change</th>
              <th className="num">Issued in total</th>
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
                  <td className="wide">{line.item.material}</td>
                  <td>{formatMrlNo(line.receipt.mrlNo)}</td>
                  <td className="num font-semibold">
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
      <ShowMore shown={shown} total={rows.length} step={PAGE_SIZE} onMore={setShown} />
    </>
  );
}
