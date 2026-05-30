import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { clearingApi } from '../services/api';
import type { ClearingResult } from '../types';

export default function RunClearingPage() {
  const { date } = useParams<{ date: string }>();
  const [results, setResults] = useState<ClearingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);

  const loadResults = () => {
    if (!date) return;
    clearingApi.getResults(date).then(setResults).catch(() => setResults(null));
  };

  useEffect(() => { loadResults(); }, [date]);

  const runClearing = async () => {
    if (!date) return;
    setLoading(true);
    setError('');
    try {
      const res = await clearingApi.run(date);
      setResults(res);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Clearing failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Clearing — {date}</h1>
        <button onClick={runClearing} disabled={loading} className="btn btn-primary">
          {loading ? 'Running...' : 'Run Clearing'}
        </button>
      </div>
      {error && <p className="text-red-600">{error}</p>}
      {!results ? (
        <p className="text-slate-500">No results yet. Run clearing after bids are submitted.</p>
      ) : (
        <div className="space-y-2">
          {results.periods.map((p) => (
            <div key={p.period} className="card">
              <button
                className="w-full text-left flex justify-between items-center"
                onClick={() => setExpanded(expanded === p.period ? null : p.period)}
              >
                <span className="font-semibold">Period {p.period}</span>
                <span className="text-sm">MCP: {p.marketClearingPrice} Rs/kWh · Allocated: {p.totalAllocatedMW} MW</span>
              </button>
              {expanded === p.period && (
                <table className="table mt-3 text-sm">
                  <thead><tr><th>Plant</th><th>Capacity MW</th><th>Rate</th></tr></thead>
                  <tbody>
                    {p.allocations.map((a) => (
                      <tr key={a.plantName}><td>{a.plantName}</td><td>{a.acceptedCapacityMW}</td><td>{a.acceptedRatePerKwh}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
