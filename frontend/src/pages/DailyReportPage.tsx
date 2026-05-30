import { useState } from 'react';
import { format } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { reportApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { DailyReport } from '../types';

export default function DailyReportPage() {
  const { plantId } = useAuthStore();
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [report, setReport] = useState<DailyReport | null>(null);

  const load = () => {
    if (!plantId) return;
    reportApi.daily(plantId, date).then(setReport).catch(() => setReport(null));
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Daily Report</h1>
      <div className="flex gap-2">
        <input type="date" className="input w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
        <button onClick={load} className="btn btn-primary">Load</button>
      </div>
      {report && (
        <>
          <div className="card overflow-x-auto">
            <table className="table text-sm">
              <thead><tr><th>Period</th><th>MW</th><th>Rate</th><th>MCP</th><th>Price1</th><th>Price2</th><th>Profit1</th><th>Profit2</th></tr></thead>
              <tbody>
                {report.rows.filter(r => r.period).map(r => (
                  <tr key={r.period}><td>{r.period}</td><td>{r.acceptedCapacityMW}</td><td>{r.acceptedRatePerKwh ?? '-'}</td>
                    <td>{r.marketClearingPrice}</td><td>{r.price1?.toLocaleString()}</td><td>{r.price2?.toLocaleString()}</td>
                    <td>{r.profit1?.toLocaleString()}</td><td>{r.profit2?.toLocaleString()}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={report.rows.filter(r => r.period)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="marketClearingPrice" stroke="#2563eb" name="MCP" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
