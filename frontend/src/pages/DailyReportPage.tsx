import { useState } from 'react';
import { format } from 'date-fns';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { reportApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { DailyReport } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Daily Report</h1>
        {plantName && <p className="text-muted-foreground text-sm mt-1">{plantName}</p>}
      </div>

      <div className="flex items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="report-date">Date</Label>
          <Input id="report-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
        </div>
        <Button onClick={load} disabled={loading}>{loading ? 'Loading...' : 'Load Report'}</Button>
      </div>

      {report && (
        <>
          {/* Summary stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="text-xs">Total Dispatched</CardDescription>
                <CardTitle className="text-xl">{fmt(totalMWh)} <span className="text-sm font-normal text-muted-foreground">MW·h</span></CardTitle>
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
            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="text-xs">Capacity Payment (Fixed)</CardDescription>
                <CardTitle className="text-xl">Rs {fmt(genCost)}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="border-green-300 bg-green-50">
              <CardHeader className="pb-1">
                <CardDescription className="text-xs text-green-800">Net Daily Income</CardDescription>
                <CardTitle className="text-xl text-green-700 flex items-center gap-1">
                  Rs {fmt(netIncome)}
                  <TrendingUp className="size-4" />
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* MCP chart */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Market Clearing Price by Period</CardTitle>
            </CardHeader>
            <CardContent className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`${v} Rs/kWh`, 'MCP']} />
                  <Line type="monotone" dataKey="marketClearingPrice" stroke="#2563eb" strokeWidth={2} dot={false} name="MCP" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Period table */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Period Breakdown</CardTitle>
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
                        <TableCell className="text-right">{fmt(r.price2)}</TableCell>
                        <TableCell className="text-right font-semibold text-green-700">{fmt(r.profit2)}</TableCell>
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
                  <span className="text-muted-foreground">Capacity Payment (Rs/Day)</span>
                  <p className="font-semibold">Rs {fmt(genCost)}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Net Income</span>
                  <p className="font-semibold text-green-700">Rs {fmt(netIncome)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
