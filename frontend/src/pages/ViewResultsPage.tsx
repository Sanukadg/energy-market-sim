import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { clearingApi, reportApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { DailyReport } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { TrendingUp } from 'lucide-react';

function fmt(n: number | undefined | null) {
  if (n == null) return '—';
  return n.toLocaleString('en-LK', { maximumFractionDigits: 0 });
}

function profitPct(profit: number | undefined | null, revenue: number | undefined | null) {
  if (!revenue || !profit) return null;
  return ((profit / revenue) * 100).toFixed(1);
}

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

  if (!report) return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Results — {date}</h1>
      <p className="text-muted-foreground text-sm">No clearing results available yet for {date}.</p>
    </div>
  );

  const rows = report.rows.filter(r => r.period);
  const totals = report.totals;
  const totalRevenue = totals?.price2;
  const totalProfit = totals?.profit2;
  const totalProfitPct = profitPct(totalProfit, totalRevenue);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Results — {date}</h1>
        {plantName && <p className="text-muted-foreground text-sm mt-1">{plantName}</p>}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="text-xs">Total Dispatched</CardDescription>
            <CardTitle className="text-xl">{fmt(totals?.acceptedCapacityMW)} <span className="text-sm font-normal text-muted-foreground">MW</span></CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="text-xs">Revenue (at MCP)</CardDescription>
            <CardTitle className="text-xl">Rs {fmt(totalRevenue)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="text-xs">Absolute Profit</CardDescription>
            <CardTitle className="text-xl text-green-700">Rs {fmt(totalProfit)}</CardTitle>
          </CardHeader>
        </Card>
        <Card className={totalProfitPct ? 'border-green-200 bg-green-50' : ''}>
          <CardHeader className="pb-1">
            <CardDescription className="text-xs">Profit Margin</CardDescription>
            <CardTitle className="text-xl text-green-700 flex items-center gap-1">
              {totalProfitPct ? `${totalProfitPct}%` : '—'}
              {totalProfitPct && <TrendingUp className="size-4" />}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Period Breakdown — {plantName}</CardTitle>
          <CardDescription className="text-xs">
            Absolute Profit = Revenue (at MCP) − Energy Cost &nbsp;·&nbsp; Margin = Profit ÷ Revenue
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead className="text-right">MW</TableHead>
                <TableHead className="text-right">Bid Rate</TableHead>
                <TableHead className="text-right">MCP</TableHead>
                <TableHead className="text-right">Revenue (MCP)</TableHead>
                <TableHead className="text-right text-green-700">Absolute Profit</TableHead>
                <TableHead className="text-right">Margin %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(r => {
                const pct = profitPct(r.profit2, r.price2);
                const dispatched = r.acceptedCapacityMW > 0;
                return (
                  <TableRow key={r.period} className={dispatched ? '' : 'opacity-40'}>
                    <TableCell>{r.period}</TableCell>
                    <TableCell className="text-right">{dispatched ? r.acceptedCapacityMW : '—'}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{r.acceptedRatePerKwh ?? '—'}</TableCell>
                    <TableCell className="text-right">{dispatched ? r.marketClearingPrice : '—'}</TableCell>
                    <TableCell className="text-right">Rs {fmt(r.price2)}</TableCell>
                    <TableCell className="text-right font-semibold text-green-700">Rs {fmt(r.profit2)}</TableCell>
                    <TableCell className="text-right">
                      {pct ? <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">{pct}%</Badge> : '—'}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <Separator className="my-3" />

          <div className="flex flex-wrap gap-6 text-sm px-1">
            <div>
              <span className="text-muted-foreground">Total Revenue (at MCP)</span>
              <p className="font-semibold">Rs {fmt(totalRevenue)}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Total Absolute Profit</span>
              <p className="font-semibold text-green-700">Rs {fmt(totalProfit)}</p>
            </div>
            {totalProfitPct && (
              <div>
                <span className="text-muted-foreground">Overall Margin</span>
                <p className="font-semibold text-green-700">{totalProfitPct}%</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
