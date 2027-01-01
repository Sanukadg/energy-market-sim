import { useState } from 'react';
import { format } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Plot } from '@lucasmarkes/hairline/react';
import { reportApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { DailyReport } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Empty, PageHead, PanelHead, Reading } from '@/components/console';
import PeriodBreakdown from '@/components/PeriodBreakdown';
import { AXIS, GRID, TOOLTIP } from '@/components/chart';
import { fmt } from '@/lib/format';

export default function DailyReportPage() {
  const { plantId, plantName } = useAuthStore();
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [report, setReport] = useState<DailyReport | null>(null);
  const [loading, setLoading] = useState(false);

  const load = () => {
    if (!plantId) return;
    setLoading(true);
    reportApi.daily(plantId, date).then(setReport).catch(() => setReport(null)).finally(() => setLoading(false));
  };

  const rows = report?.rows.filter(r => r.period) ?? [];
  const totals = report?.totals;

  const totalRevenue = totals?.price2;
  const totalProfit = totals?.profit2;
  const genCost = report?.generationCapacityCostPerDay ?? 0;
  const netIncome = (totalProfit ?? 0) + genCost;
  const totalMWh = rows.reduce((s, r) => s + (r.acceptedCapacityMW ?? 0), 0);

  return (
    <>
      <PageHead
        title="Daily Report"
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
        {plantName && <p>{plantName}</p>}
      </PageHead>

      {!report ? (
        <section className="panel">
          <Empty figure={<Plot label="An empty chart" />} title="No report loaded">
            <p>Pick a date and load it. A day has a report once it has been cleared.</p>
          </Empty>
        </section>
      ) : (
        <>
          <section className="panel">
            <dl className="readings">
              <Reading lead label="Net Daily Income" unit="Rs">{fmt(netIncome)}</Reading>
              <Reading label="Absolute Profit" unit="Rs">{fmt(totalProfit)}</Reading>
              <Reading label="Capacity Payment (Fixed)" unit="Rs">{fmt(genCost)}</Reading>
              <Reading label="Revenue (at MCP)" unit="Rs">{fmt(totalRevenue)}</Reading>
              <Reading label="Total Dispatched" unit="MWh">{fmt(totalMWh)}</Reading>
            </dl>
          </section>

          <section className="panel">
            <PanelHead title="Market Clearing Price by Period" hint="Rs/kWh" />
            <div className="h-64 px-4 py-5">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid {...GRID} />
                  <XAxis dataKey="period" {...AXIS} />
                  <YAxis {...AXIS} />
                  <Tooltip {...TOOLTIP} labelFormatter={(p) => `Period ${p}`} formatter={(v) => [`${v} Rs/kWh`, 'MCP']} />
                  <Line type="stepAfter" dataKey="marketClearingPrice" stroke="var(--color-cool)" strokeWidth={2} dot={false} name="MCP" isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <PeriodBreakdown
            title="Period Breakdown"
            rows={rows}
            totals={[
              ['Total Revenue (at MCP)', `Rs ${fmt(totalRevenue)}`],
              ['Capacity Payment (Rs/Day)', `Rs ${fmt(genCost)}`],
              ['Net Income', `Rs ${fmt(netIncome)}`],
            ]}
          />
        </>
      )}
    </>
  );
}
