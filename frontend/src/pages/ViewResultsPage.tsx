import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { clearingApi, reportApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { ClearingResult, DailyReport } from '../types';

export default function ViewResultsPage() {
  const { date } = useParams<{ date: string }>();
  const { plantId, plantName } = useAuthStore();
  const [clearing, setClearing] = useState<ClearingResult | null>(null);
  const [report, setReport] = useState<DailyReport | null>(null);

  useEffect(() => {
    if (!date) return;
    clearingApi.getResults(date).then(setClearing).catch(() => setClearing(null));
    if (plantId) {
      reportApi.daily(plantId, date).then(setReport).catch(() => setReport(null));
    }
  }, [date, plantId]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Results — {date}</h1>
      {!clearing && !report ? (
        <p className="text-slate-500">No clearing results available yet.</p>
      ) : (
        <>
          {report && (
            <div className="card">
              <h2 className="font-semibold mb-3">{plantName} — Daily Summary</h2>
              <table className="table text-sm">
                <thead>
                  <tr><th>Period</th><th>Accepted MW</th><th>Rate</th><th>MCP</th><th>Profit1</th><th>Profit2</th></tr>
                </thead>
                <tbody>
                  {report.rows.filter(r => r.period).map((r) => (
                    <tr key={r.period}>
                      <td>{r.period}</td>
                      <td>{r.acceptedCapacityMW}</td>
                      <td>{r.acceptedRatePerKwh ?? '-'}</td>
                      <td>{r.marketClearingPrice}</td>
                      <td>{r.profit1?.toLocaleString()}</td>
                      <td>{r.profit2?.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr className="font-semibold bg-slate-50">
                    <td>TOTAL</td>
                    <td>{report.totals.acceptedCapacityMW}</td>
                    <td>-</td><td>-</td>
                    <td>{report.totals.profit1?.toLocaleString()}</td>
                    <td>{report.totals.profit2?.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
