import { useState } from 'react';
import { format } from 'date-fns';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { reportApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { MonthlyReport, MarketCostComparison } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { TrendingDown, TrendingUp } from 'lucide-react';

function fmt(n: number | undefined | null) {
  if (n == null) return '—';
  return n.toLocaleString('en-LK', { maximumFractionDigits: 0 });
}

function profitPct(profit: number | undefined | null, revenue: number | undefined | null) {
  if (!revenue || !profit) return null;
  return ((profit / revenue) * 100).toFixed(1);
}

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
  const totalEnergyCost = (totalRevenue != null && totalProfit != null) ? totalRevenue - totalProfit : null;
  const totalProfitPct = profitPct(totalProfit, totalRevenue);

  const chartData = report?.rows.map(r => ({
    label: r.label,
    Profit: r.dailyProfit2 ?? 0,
    Revenue: r.dailyPrice2 ?? 0,
  })) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {role === 'NSO_ADMIN' ? 'Monthly Market Analysis' : 'Monthly Report'}
        </h1>
        {report?.plantName && (
          <p className="text-muted-foreground text-sm mt-1">{report.plantName}</p>
        )}
      </div>

      <div className="flex items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="report-month">Month</Label>
          <Input id="report-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40" />
        </div>
        <Button onClick={load} disabled={loading}>{loading ? 'Loading...' : 'Load Report'}</Button>
      </div>

      {/* NSO competition impact summary */}
      {comparison && role === 'NSO_ADMIN' && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Competition Impact — {comparison.month}</CardTitle>
            <CardDescription>{comparison.summary}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Market Cost</p>
                <p className="font-semibold">Rs {fmt(comparison.totalMarketCost)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Cost-Plus Baseline</p>
                <p className="font-semibold">Rs {fmt(comparison.totalCounterfactualCost)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Savings</p>
                <p className={`font-semibold flex items-center gap-1 ${comparison.costDifference <= 0 ? 'text-green-700' : 'text-red-600'}`}>
                  {comparison.costDifference <= 0 ? <TrendingDown className="size-3.5" /> : <TrendingUp className="size-3.5" />}
                  Rs {fmt(Math.abs(comparison.costDifference))}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Savings %</p>
                <p className={`font-semibold ${comparison.savingsPercent >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                  {comparison.savingsPercent}%
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              {comparison.clearingDays} clearing days · {comparison.totalDispatchedMwh} MWh dispatched ·
              avg MCP {comparison.avgMarketClearingPrice} vs avg cost {comparison.avgWeightedEnergyCost} Rs/kWh
            </p>
          </CardContent>
        </Card>
      )}

      {report && (
        <>
          {/* Summary stats (plant view) */}
          {role !== 'NSO_ADMIN' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-1">
                  <CardDescription className="text-xs">Total Dispatched</CardDescription>
                  <CardTitle className="text-xl">{fmt(totals?.acceptedMWh)} <span className="text-sm font-normal text-muted-foreground">MWh</span></CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-1">
                  <CardDescription className="text-xs">Monthly Revenue</CardDescription>
                  <CardTitle className="text-xl">Rs {fmt(totalRevenue)}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-1">
                  <CardDescription className="text-xs">Energy Cost</CardDescription>
                  <CardTitle className="text-xl text-orange-700">Rs {fmt(totalEnergyCost)}</CardTitle>
                </CardHeader>
              </Card>
              <Card className={totalProfitPct ? 'border-green-200 bg-green-50' : ''}>
                <CardHeader className="pb-1">
                  <CardDescription className="text-xs">Profit &amp; Margin</CardDescription>
                  <CardTitle className="text-xl text-green-700 flex items-center gap-1.5">
                    Rs {fmt(totalProfit)}
                    {totalProfitPct && (
                      <span className="text-sm font-medium bg-green-100 text-green-700 px-1.5 py-0.5 rounded flex items-center gap-1">
                        {totalProfitPct}% <TrendingUp className="size-3" />
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>
          )}

          {/* Chart */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                {role === 'NSO_ADMIN' ? 'Plant Profits' : 'Daily Profit'}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`Rs ${fmt(typeof v === 'number' ? v : 0)}`, '']} />
                  <Bar dataKey="Profit" fill="#16a34a" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Table */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{role === 'NSO_ADMIN' ? 'Per-Plant Summary' : 'Daily Breakdown'}</CardTitle>
              <CardDescription className="text-xs">
                Revenue (MCP) − Energy Cost = Profit
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{role === 'NSO_ADMIN' ? 'Plant' : 'Date'}</TableHead>
                    <TableHead className="text-right">MWh</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right text-orange-700">Energy Cost</TableHead>
                    <TableHead className="text-right text-green-700">Profit</TableHead>
                    <TableHead className="text-right">Margin %</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.rows.map(r => {
                    const energyCost = (r.dailyPrice2 != null && r.dailyProfit2 != null) ? r.dailyPrice2 - r.dailyProfit2 : null;
                    const pct = profitPct(r.dailyProfit2, r.dailyPrice2);
                    return (
                      <TableRow key={r.label}>
                        <TableCell className="font-medium">{r.label}</TableCell>
                        <TableCell className="text-right">{fmt(r.acceptedMWh)}</TableCell>
                        <TableCell className="text-right">Rs {fmt(r.dailyPrice2)}</TableCell>
                        <TableCell className="text-right text-orange-700">Rs {fmt(energyCost)}</TableCell>
                        <TableCell className="text-right font-medium text-green-700">Rs {fmt(r.dailyProfit2)}</TableCell>
                        <TableCell className="text-right">
                          {pct ? <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">{pct}%</Badge> : '—'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <Separator className="my-3" />

              <div className="flex flex-wrap items-center gap-2 text-sm px-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">Revenue</span>
                  <span className="font-semibold">Rs {fmt(totalRevenue)}</span>
                </div>
                <span className="text-muted-foreground">−</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">Energy Cost</span>
                  <span className="font-semibold text-orange-700">Rs {fmt(totalEnergyCost)}</span>
                </div>
                <span className="text-muted-foreground">=</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">Profit</span>
                  <span className="font-semibold text-green-700">Rs {fmt(totalProfit)}</span>
                  {totalProfitPct && role !== 'NSO_ADMIN' && (
                    <Badge className="bg-green-100 text-green-700 border-green-200 text-xs">{totalProfitPct}%</Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
