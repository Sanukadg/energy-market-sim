import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Plot } from '@lucasmarkes/hairline/react';
import { clearingApi, reportApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { DailyReport } from '../types';
import { Empty, PageHead, Reading } from '@/components/console';
import PeriodBreakdown from '@/components/PeriodBreakdown';
import { fmt, NONE, profitPct } from '@/lib/format';

export default function ViewResultsPage() {
  const { date } = useParams<{ date: string }>();
  const { plantId, plantName } = useAuthStore();
  const [report, setReport] = useState<DailyReport | null>(null);

  useEffect(() => {
    if (!date) return;
    clearingApi.getResults(date).catch(() => null);
    if (plantId) {
      reportApi.daily(plantId, date).then(setReport).catch(() => setReport(null));
    }
  }, [date, plantId]);

  const head = <PageHead title={<>Results, <span className="m">{date}</span></>}>{plantName && <p>{plantName}</p>}</PageHead>;

  if (!report) return (
    <>
      {head}
      <section className="panel">
        <Empty figure={<Plot label="An empty chart" />} title="No clearing results yet">
          <p>No clearing results available yet for {date}.</p>
        </Empty>
      </section>
    </>
  );

  const rows = report.rows.filter(r => r.period);
  const totals = report.totals;
  const totalRevenue = totals?.price2;
  const totalProfit = totals?.profit2;
  const totalProfitPct = profitPct(totalProfit, totalRevenue);

  return (
    <>
      {head}
      <section className="panel">
        <dl className="readings">
          <Reading lead label="Absolute Profit" unit="Rs">{fmt(totalProfit)}</Reading>
          <Reading label="Revenue (at MCP)" unit="Rs">{fmt(totalRevenue)}</Reading>
          <Reading label="Total Dispatched" unit="MW">{fmt(totals?.acceptedCapacityMW)}</Reading>
          <Reading label="Profit Margin">{totalProfitPct ? `${totalProfitPct}%` : NONE}</Reading>
        </dl>
      </section>
      <PeriodBreakdown
        title={`Period Breakdown, ${plantName}`}
        rows={rows}
        totals={[
          ['Total Revenue (at MCP)', `Rs ${fmt(totalRevenue)}`],
          ['Total Absolute Profit', `Rs ${fmt(totalProfit)}`],
          ...(totalProfitPct ? [['Overall Margin', `${totalProfitPct}%`] as [string, string]] : []),
        ]}
      />
    </>
  );
}
