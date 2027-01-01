import { useState } from 'react';
import { format } from 'date-fns';
import { Plot } from '@lucasmarkes/hairline/react';
import { clearingApi, plantApi } from '../services/api';
import type { ClearingResult, Plant } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Empty, Notice, PageHead, PanelHead, Reading } from '@/components/console';
import MarketDay from '@/components/MarketDay';
import { fmt, label, NONE } from '@/lib/format';

interface PlantSummary {
  name: string;
  fuelType: string;
  periodsDispatched: number;
  totalMW: number;
  avgMW: number;
  avgBidRate: number | null;
}

export default function NsoDailyReportPage() {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [clearing, setClearing] = useState<ClearingResult | null>(null);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    setClearing(null);
    try {
      const [result, plantList] = await Promise.all([
        clearingApi.getResults(date),
        plantApi.list(),
      ]);
      setClearing(result);
      setPlants(plantList);
    } catch {
      setError('No clearing results found for this date.');
    } finally {
      setLoading(false);
    }
  };

  // Derive plant names from clearing result (in dispatch order by total MW)
  const allPlantNames: string[] = clearing
    ? Array.from(
        new Set(
          clearing.periods.flatMap(p => [
            ...p.allocations.map(a => a.plantName),
            ...p.nonSelectedPlants,
          ])
        )
      ).sort((a, b) => {
        const totA = clearing.periods.reduce((s, p) => s + (p.allocations.find(x => x.plantName === a)?.acceptedCapacityMW ?? 0), 0);
        const totB = clearing.periods.reduce((s, p) => s + (p.allocations.find(x => x.plantName === b)?.acceptedCapacityMW ?? 0), 0);
        return totB - totA;
      })
    : [];



  // Per-plant summary
  const plantSummaries: PlantSummary[] = allPlantNames.map((name) => {
    const matchedPlant = plants.find(p => p.name === name);
    const dispatchedPeriods = clearing?.periods.filter(p => p.allocations.some(a => a.plantName === name)) ?? [];
    const totalMW = dispatchedPeriods.reduce((s, p) => s + (p.allocations.find(a => a.plantName === name)?.acceptedCapacityMW ?? 0), 0);
    const rates = dispatchedPeriods.map(p => p.allocations.find(a => a.plantName === name)?.acceptedRatePerKwh ?? 0).filter(r => r > 0);
    const avgRate = rates.length ? rates.reduce((s, r) => s + r, 0) / rates.length : null;
    return {
      name,
      fuelType: matchedPlant?.fuelType ?? '',
      periodsDispatched: dispatchedPeriods.length,
      totalMW,
      avgMW: dispatchedPeriods.length ? totalMW / dispatchedPeriods.length : 0,
      avgBidRate: avgRate,
    };
  });

  const totalMWAll = plantSummaries.reduce((s, p) => s + p.totalMW, 0);
  const avgMCP = clearing
    ? clearing.periods.reduce((s, p) => s + p.marketClearingPrice, 0) / clearing.periods.length
    : null;
  const plantsDispatched = plantSummaries.filter(p => p.periodsDispatched > 0).length;

  const mwAt = new Map(clearing?.periods.map((p) => [p.period, new Map(p.allocations.map((a) => [a.plantName, a.acceptedCapacityMW]))]));
  const maxMW = Math.max(1, ...(clearing?.periods.flatMap((p) => p.allocations.map((a) => a.acceptedCapacityMW)) ?? []));
  const hours = clearing?.periods.map((p) => ({
    period: p.period, demand: p.marketCapacityMW, committed: 0, market: p.marketCapacityMW,
    cleared: p.totalAllocatedMW, price: p.marketClearingPrice,
  })) ?? [];

  return (
    <>
      <PageHead
        title="Daily Dispatch Report"
        actions={
          <>
            <div className="field">
              <label htmlFor="report-date">Date</label>
              <Input id="report-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
            </div>
            <Button onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Load Report'}</Button>
          </>
        }
      >
        <p>Per-plant dispatch breakdown for a cleared schedule</p>
      </PageHead>

      {error && <Notice ok={false}>{error}</Notice>}

      {!clearing ? (
        <section className="panel">
          <Empty figure={<Plot label="An empty chart" />} title="No report loaded">
            <p>Pick a date and load it. A day has a report once it has been cleared.</p>
          </Empty>
        </section>
      ) : (
        <>
          <section className="panel">
            <dl className="readings">
              <Reading lead label="Average MCP" unit="Rs/kWh">{fmt(avgMCP, 2)}</Reading>
              <Reading label="Total Dispatched" unit="MWh">{fmt(totalMWAll)}</Reading>
              <Reading label="Plants Dispatched" unit={`of ${allPlantNames.length}`}>{plantsDispatched}</Reading>
              <Reading label="Periods Cleared">{clearing.periods.length}</Reading>
            </dl>
          </section>

          <section className="panel">
            <PanelHead title="Dispatch and price by period" hint="Columns are MW cleared against market capacity. The line beneath is the Market Clearing Price." />
            <MarketDay hours={hours} marketOnly />
          </section>

          <section className="panel">
            <PanelHead title="Plant-wise Dispatch" hint="MW dispatched by each plant in each period, largest plant first. Stronger blue is more MW." />
            <div className="overflow-x-auto px-6 py-5">
              <table className="dispatch">
                <thead>
                  <tr><th>Plant</th>{clearing.periods.map((p) => <th key={p.period}>{p.period}</th>)}</tr>
                </thead>
                <tbody>
                  {allPlantNames.map((n) => (
                    <tr key={n}>
                      <th scope="row">{n}</th>
                      {clearing.periods.map((p) => {
                        const mw = mwAt.get(p.period)?.get(n);
                        const share = mw ? mw / maxMW : 0;
                        return (
                          <td
                            key={p.period}
                            style={mw ? {
                              background: `color-mix(in oklab, var(--color-cool) ${Math.round(18 + share * 82)}%, var(--color-paper-3))`,
                              color: share > 0.45 ? 'var(--color-paper-3)' : 'var(--color-ink)',
                            } : undefined}
                          >
                            {mw ? fmt(mw) : ''}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <PanelHead title="Per-Plant Summary" />
            <div className="overflow-x-auto">
              <table className="ledger pin">
                <thead>
                  <tr><th>Plant</th><th>Fuel</th><th className="n">Periods Dispatched</th><th className="n">Total MWh</th><th className="n">Avg MW / Period</th><th className="n">Avg Bid Rate (Rs/kWh)</th></tr>
                </thead>
                <tbody>
                  {plantSummaries.map((p) => {
                    const on = p.periodsDispatched > 0;
                    return (
                      <tr key={p.name} className={on ? undefined : 'off'}>
                        <td className="font-medium">{p.name}</td>
                        <td>{label(p.fuelType)}</td>
                        <td className="n">{on ? `${p.periodsDispatched} / ${clearing.periods.length}` : NONE}</td>
                        <td className="n">{on ? fmt(p.totalMW) : NONE}</td>
                        <td className="n">{on ? fmt(p.avgMW, 1) : NONE}</td>
                        <td className="n">{fmt(p.avgBidRate, 2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <details>
              <summary className="cursor-pointer px-6 py-4 text-sm font-medium text-ink-2 hover:text-ink">Show per-period detail</summary>
              <div className="seam overflow-x-auto">
                <table className="ledger pin">
                  <thead>
                    <tr><th>Period</th><th className="n">MCP (Rs/kWh)</th><th className="n">Total MW</th>{allPlantNames.map((n) => <th key={n} className="n">{n}</th>)}</tr>
                  </thead>
                  <tbody>
                    {clearing.periods.map((p) => (
                      <tr key={p.period}>
                        <td className="m">{p.period}</td>
                        <td className="n">{p.marketClearingPrice}</td>
                        <td className="n">{p.totalAllocatedMW}</td>
                        {allPlantNames.map((n) => <td key={n} className="n">{mwAt.get(p.period)?.get(n) ?? <span className="text-dim">{NONE}</span>}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>
        </>
      )}
    </>
  );
}
