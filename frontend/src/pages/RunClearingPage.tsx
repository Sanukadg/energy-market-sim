import { Fragment, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Plot } from '@lucasmarkes/hairline/react';
import { clearingApi, scheduleApi } from '../services/api';
import type { ClearingResult, Schedule } from '../types';
import { Button } from '@/components/ui/button';
import { Empty, Notice, PageHead, PanelHead } from '@/components/console';
import MarketDay from '@/components/MarketDay';
import { fmt } from '@/lib/format';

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

  const [schedule, setSchedule] = useState<Schedule | null>(null);
  useEffect(() => {
    if (date) scheduleApi.get(date).then(setSchedule).catch(() => setSchedule(null));
  }, [date]);

  const slots = new Map(schedule?.hourlySlots.map((s) => [s.period, s]));
  const hours = results?.periods.map((p) => ({
    period: p.period,
    demand: slots.get(p.period)?.totalDemandMW ?? p.marketCapacityMW,
    committed: slots.get(p.period)?.committedCapacityMW ?? 0,
    market: p.marketCapacityMW,
    cleared: p.totalAllocatedMW,
    price: p.marketClearingPrice,
  })) ?? [];

  return (
    <>
      <PageHead
        title={<>Clearing, <span className="m">{date}</span></>}
        actions={<Button onClick={runClearing} disabled={loading}>{loading ? 'Running…' : 'Run Clearing'}</Button>}
      >
        <p>Execute merit-order dispatch and generate plant reports.</p>
      </PageHead>
      {error && <Notice ok={false}>{error}</Notice>}
      {!results ? (
        <section className="panel">
          <Empty figure={<Plot label="An empty chart" />} title="No results yet">
            <p>Run clearing after bids are submitted.</p>
          </Empty>
        </section>
      ) : (
        <>
          <section className="panel"><MarketDay hours={hours} marketOnly={!schedule} /></section>
          <section className="panel">
            <PanelHead title="Periods" hint="Open a period to see which plants were selected." />
            <div className="overflow-x-auto">
              <table className="ledger pin">
                <thead>
                  <tr><th>Period</th><th className="n">Market (MW)</th><th className="n">Allocated (MW)</th><th className="n">MCP (Rs/kWh)</th><th className="n">Plants selected</th></tr>
                </thead>
                <tbody>
                  {results.periods.map((p) => {
                    const isOpen = expanded === p.period;
                    return (
                      <Fragment key={p.period}>
                        <tr className={p.allocations.length === 0 ? 'off' : undefined}>
                          <td>
                            <button type="button" className="btn btn-sm btn-ghost -ml-3" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : p.period)}>
                              {isOpen ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />} Period {p.period}
                            </button>
                          </td>
                          <td className="n">{fmt(p.marketCapacityMW)}</td>
                          <td className="n">{fmt(p.totalAllocatedMW)}</td>
                          <td className="n">{p.marketClearingPrice}</td>
                          <td className="n">{p.allocations.length}</td>
                        </tr>
                        {isOpen && (p.allocations.length === 0 ? (
                          <tr><td colSpan={5} className="bg-paper-3 text-dim">No plant was selected in this period.</td></tr>
                        ) : p.allocations.map((a) => (
                          <tr key={a.plantName}>
                            <td className="bg-paper-3! pl-14!">{a.plantName}</td>
                            <td className="bg-paper-3" />
                            <td className="n bg-paper-3">{a.acceptedCapacityMW}</td>
                            <td className="n bg-paper-3">{a.acceptedRatePerKwh}</td>
                            <td className="bg-paper-3" />
                          </tr>
                        )))}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
