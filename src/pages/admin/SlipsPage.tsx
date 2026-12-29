import logoUrl from '../../assets/report-logo.png?inline';
import { SlipsTable } from '../../components/SlipsTable';
import { download } from '../../lib/download';
import { today } from '../../lib/format';
import { groupBySlip } from '../../lib/report';
import { createWorkbook } from '../../lib/workbook';
import { ReportPage, type ReportData } from './ReportPage';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function SlipsPage() {
  return (
    <ReportPage title="Slips" showsCancelled>
      {(data) => (
        <SlipsTable
          showSite
          slips={groupBySlip(data.lines)}
          cancelled={groupBySlip(data.cancelled)}
          action={
            <button
              type="button"
              className="btn"
              data-tour="excel"
              onClick={() => downloadReport(data)}
            >
              Download Excel report
            </button>
          }
        />
      )}
    </ReportPage>
  );
}

function downloadReport(data: ReportData) {
  const logo = Uint8Array.from(atob(logoUrl.slice(logoUrl.indexOf(',') + 1)), (byte) =>
    byte.charCodeAt(0),
  );
  download(`material-received-report-${today()}.xlsx`, createWorkbook(data, logo), XLSX);
}
