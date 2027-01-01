import { useState } from 'react';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Plot } from '@lucasmarkes/hairline/react';
import { reportApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { MonthlyReport, MarketCostComparison } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Empty, PageHead, PanelHead, Reading } from '@/components/console';
import { AXIS, GRID, TOOLTIP } from '@/components/chart';
import { fmt, NONE, profitPct } from '@/lib/format';

export default function MonthlyReportPage() {
  const { plantId, role } = useAuthStore();
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [comparison, setComparison] = useState<MarketCostComparison | null>(null);
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true);
    if (role === 'NSO_ADMIN') {
      Promise.all([
        reportApi.monthlyAll(month).then(setReport),
        reportApi.marketComparison(month).then(setComparison).catch(() => setComparison(null)),
      ]).finally(() => setLoading(false));
    } else if (plantId) {
      reportApi.monthly(plantId, month).then(setReport).catch(() => setReport(null)).finally(() => setLoading(false));
    }
  };

  const totals = report?.totals;
  const totalRevenue = totals?.dailyPrice2;
  const totalProfit = totals?.dailyProfit2;
  const totalProfitPct = profitPct(totalProfit, totalRevenue);

  const chartData = report?.rows.map(r => ({
    label: r.label,
    Profit: r.dailyProfit2 ?? 0,
  })) ?? [];

  const isAdmin = role === 'NSO_ADMIN';
  const costTop = comparison ? Math.max(1, comparison.totalMarketCost, comparison.totalCounterfactualCost) : 1;

  return (
    <>
      <PageHead
        title={isAdmin ? 'Monthly Market Analysis' : 'Monthly Report'}
        actions={
          <>
            <div className="field">
              <label htmlFor="report-month">Month</label>
              <Input id="report-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-44" />
            </div>
            <Button onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Load Report'}</Button>
          </>
        }
      >
        {report?.plantName && <p>{report.plantName}</p>}
      </PageHead>

      {!report && !comparison && (
        <section className="panel">
          <Empty figure={<Plot label="An empty chart" />} title="No report loaded">
            <p>Pick a month and load it. Figures come from the days cleared in that month.</p>
          </Empty>
        </section>
      )}

      {comparison && isAdmin && (
        <section className="panel">
          <PanelHead title={`Competition Impact, ${comparison.month}`} hint={comparison.summary} />
          <div className="grid gap-4 px-6 py-5">
            {([
              ['Market Cost', comparison.totalMarketCost, 'bg-cool'],
              ['Cost-Plus Baseline', comparison.totalCounterfactualCost, 'bg-rule-2'],
            ] as const).map(([name, value, fill]) => (
              <div key={name} className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[160px_minmax(0,1fr)_180px]">
                <span className="text-sm text-dim">{name}</span>
                <span aria-hidden className="h-5"><span className={`block h-full ${fill}`} style={{ width: `${(Math.max(0, value) / costTop) * 100}%` }} /></span>
                <span className="m sm:text-right">Rs {fmt(value)}</span>
              </div>
            ))}
          </div>
          <dl className="readings">
            <Reading label="Savings" unit="Rs" className={comparison.costDifference <= 0 ? 'text-ok' : 'text-bad'}>{fmt(Math.abs(comparison.costDifference))}</Reading>
            <Reading label="Savings %" className={comparison.savingsPercent >= 0 ? 'text-ok' : 'text-bad'}>{comparison.savingsPercent}%</Reading>
            <Reading label="Clearing days">{comparison.clearingDays}</Reading>
            <Reading label="Dispatched" unit="MWh">{fmt(comparison.totalDispatchedMwh)}</Reading>
            <Reading label="Avg MCP" unit="Rs/kWh">{comparison.avgMarketClearingPrice}</Reading>
            <Reading label="Avg cost" unit="Rs/kWh">{comparison.avgWeightedEnergyCost}</Reading>
          </dl>
        </section>
      )}

      {report && (
        <>
          {!isAdmin && (
            <section className="panel">
              <dl className="readings">
                <Reading lead label="Absolute Profit" unit="Rs">{fmt(totalProfit)}</Reading>
                <Reading label="Monthly Revenue" unit="Rs">{fmt(totalRevenue)}</Reading>
                <Reading label="Total Dispatched" unit="MWh">{fmt(totals?.acceptedMWh)}</Reading>
                <Reading label="Profit Margin">{totalProfitPct ? `${totalProfitPct}%` : NONE}</Reading>
              </dl>
            </section>
          )}

          <section className="panel">
            <PanelHead title={isAdmin ? 'Plant Profits' : 'Daily Absolute Profit'} hint="Rs" />
            <div className="h-64 px-4 py-5">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid {...GRID} />
                  <XAxis dataKey="label" {...AXIS} />
                  <YAxis tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`} {...AXIS} />
                  <Tooltip {...TOOLTIP} formatter={(v) => [`Rs ${fmt(typeof v === 'number' ? v : 0)}`, 'Profit']} />
                  <Bar dataKey="Profit" fill="var(--color-cool)" maxBarSize={24} radius={[2, 2, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="panel">
            <PanelHead title={isAdmin ? 'Per-Plant Summary' : 'Daily Breakdown'} />
            <div className="overflow-x-auto">
              <table className="ledger pin">
                <thead>
                  <tr><th>{isAdmin ? 'Plant' : 'Date'}</th><th className="n">MWh</th><th className="n">Revenue (MCP), Rs</th><th className="n">Absolute Profit, Rs</th><th className="n">Margin %</th></tr>
                </thead>
                <tbody>
                  {report.rows.map(r => {
                    const pct = profitPct(r.dailyProfit2, r.dailyPrice2);
                    return (
                      <tr key={r.label}>
                        <td className={isAdmin ? 'font-medium' : 'm'}>{r.label}</td>
                        <td className="n">{fmt(r.acceptedMWh)}</td>
                        <td className="n">{fmt(r.dailyPrice2)}</td>
                        <td className="n">{fmt(r.dailyProfit2)}</td>
                        <td className="n">{pct ? `${pct}%` : NONE}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td className="n">{fmt(totals?.acceptedMWh)}</td>
                    <td className="n">{fmt(totalRevenue)}</td>
                    <td className="n">{fmt(totalProfit)}</td>
                    <td className="n">{totalProfitPct && !isAdmin ? `${totalProfitPct}%` : NONE}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
