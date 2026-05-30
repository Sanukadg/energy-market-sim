import { useState } from 'react';
import { format } from 'date-fns';
import {
  ComposedChart, Bar, Line, LineChart, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer,
} from 'recharts';
import { clearingApi, plantApi } from '../services/api';
import type { ClearingResult, Plant } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';

const PLANT_COLORS = [
  '#2563eb', '#dc2626', '#16a34a', '#d97706',
  '#7c3aed', '#0891b2', '#be185d', '#78350f', '#059669', '#ea580c',
];

function fmt(n: number | undefined | null, decimals = 0) {
  if (n == null) return '—';
  return n.toLocaleString('en-LK', { maximumFractionDigits: decimals });
}

interface PlantSummary {
  name: string;
  fuelType: string;
  color: string;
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

  const colorMap = Object.fromEntries(allPlantNames.map((n, i) => [n, PLANT_COLORS[i % PLANT_COLORS.length]]));

  // Chart data: one entry per period
  const chartData = clearing?.periods.map(p => {
    const entry: Record<string, number> = { period: p.period, MCP: p.marketClearingPrice };
    allPlantNames.forEach(name => {
      entry[name] = p.allocations.find(a => a.plantName === name)?.acceptedCapacityMW ?? 0;
    });
    return entry;
  }) ?? [];

  // Per-plant summary
  const plantSummaries: PlantSummary[] = allPlantNames.map((name, i) => {
    const matchedPlant = plants.find(p => p.name === name);
    const dispatchedPeriods = clearing?.periods.filter(p => p.allocations.some(a => a.plantName === name)) ?? [];
    const totalMW = dispatchedPeriods.reduce((s, p) => s + (p.allocations.find(a => a.plantName === name)?.acceptedCapacityMW ?? 0), 0);
    const rates = dispatchedPeriods.map(p => p.allocations.find(a => a.plantName === name)?.acceptedRatePerKwh ?? 0).filter(r => r > 0);
    const avgRate = rates.length ? rates.reduce((s, r) => s + r, 0) / rates.length : null;
    return {
      name,
      fuelType: matchedPlant?.fuelType ?? '—',
      color: PLANT_COLORS[i % PLANT_COLORS.length],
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Daily Dispatch Report</h1>
        <p className="text-muted-foreground text-sm mt-1">Per-plant dispatch breakdown for a cleared schedule</p>
      </div>

      <div className="flex items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="report-date">Date</Label>
          <Input id="report-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
        </div>
        <Button onClick={load} disabled={loading}>{loading ? 'Loading...' : 'Load Report'}</Button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {clearing && (
        <>
          {/* Summary stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="text-xs">Periods Cleared</CardDescription>
                <CardTitle className="text-xl">{clearing.periods.length}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="text-xs">Plants Dispatched</CardDescription>
                <CardTitle className="text-xl">{plantsDispatched} <span className="text-sm font-normal text-muted-foreground">of {allPlantNames.length}</span></CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="text-xs">Total Dispatched</CardDescription>
                <CardTitle className="text-xl">{fmt(totalMWAll)} <span className="text-sm font-normal text-muted-foreground">MW·h</span></CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="text-xs">Average MCP</CardDescription>
                <CardTitle className="text-xl">{fmt(avgMCP, 2)} <span className="text-sm font-normal text-muted-foreground">Rs/kWh</span></CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* Dispatch chart */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Dispatch by Plant — Per Period</CardTitle>
              <CardDescription className="text-xs">
                Stacked bars = MW dispatched per plant. Line = Market Clearing Price (right axis).
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 4, right: 40, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} label={{ value: 'Period', position: 'insideBottomRight', offset: -4, fontSize: 11 }} />
                  <YAxis yAxisId="mw" tick={{ fontSize: 11 }} label={{ value: 'MW', angle: -90, position: 'insideLeft', fontSize: 11 }} />
                  <YAxis yAxisId="mcp" orientation="right" tick={{ fontSize: 11 }} label={{ value: 'Rs/kWh', angle: 90, position: 'insideRight', fontSize: 11 }} />
                  <Tooltip
                    formatter={(value, name) =>
                      name === 'MCP' ? [`${value} Rs/kWh`, 'MCP'] : [`${value} MW`, name]
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {allPlantNames.map(name => (
                    <Bar
                      key={name}
                      yAxisId="mw"
                      dataKey={name}
                      stackId="dispatch"
                      fill={colorMap[name]}
                      maxBarSize={32}
                    />
                  ))}
                  <Line
                    yAxisId="mcp"
                    type="monotone"
                    dataKey="MCP"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={false}
                    name="MCP"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Per-plant line chart */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Plant-wise Dispatch — Per Period</CardTitle>
              <CardDescription className="text-xs">
                One line per plant showing dispatched MW across all periods.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} label={{ value: 'Period', position: 'insideBottomRight', offset: -4, fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} label={{ value: 'MW', angle: -90, position: 'insideLeft', fontSize: 11 }} />
                  <Tooltip formatter={(value, name) => [`${value} MW`, name]} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {allPlantNames.map(name => (
                    <Line
                      key={name}
                      type="monotone"
                      dataKey={name}
                      stroke={colorMap[name]}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Per-plant summary table */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Per-Plant Summary</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plant</TableHead>
                    <TableHead>Fuel</TableHead>
                    <TableHead className="text-right">Periods Dispatched</TableHead>
                    <TableHead className="text-right">Total MW·h</TableHead>
                    <TableHead className="text-right">Avg MW / Period</TableHead>
                    <TableHead className="text-right">Avg Bid Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plantSummaries.map(p => (
                    <TableRow key={p.name} className={p.periodsDispatched === 0 ? 'opacity-40' : ''}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                          <span className="font-medium">{p.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{p.fuelType}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {p.periodsDispatched > 0
                          ? <span>{p.periodsDispatched} <span className="text-muted-foreground text-xs">/ {clearing.periods.length}</span></span>
                          : '—'}
                      </TableCell>
                      <TableCell className="text-right font-medium">{p.periodsDispatched > 0 ? fmt(p.totalMW) : '—'}</TableCell>
                      <TableCell className="text-right">{p.periodsDispatched > 0 ? fmt(p.avgMW, 1) : '—'}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{p.avgBidRate != null ? `${fmt(p.avgBidRate, 2)} Rs/kWh` : '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Separator className="my-3" />

              {/* Per-period detail toggle */}
              <details className="group">
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground select-none py-1">
                  Show per-period detail ▸
                </summary>
                <div className="mt-3 overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Period</TableHead>
                        <TableHead className="text-right">MCP (Rs/kWh)</TableHead>
                        <TableHead className="text-right">Total MW</TableHead>
                        {allPlantNames.map(n => (
                          <TableHead key={n} className="text-right" style={{ color: colorMap[n] }}>{n}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {clearing.periods.map(p => (
                        <TableRow key={p.period}>
                          <TableCell>{p.period}</TableCell>
                          <TableCell className="text-right font-mono">{p.marketClearingPrice}</TableCell>
                          <TableCell className="text-right font-medium">{p.totalAllocatedMW}</TableCell>
                          {allPlantNames.map(n => {
                            const alloc = p.allocations.find(a => a.plantName === n);
                            return (
                              <TableCell key={n} className="text-right">
                                {alloc ? alloc.acceptedCapacityMW : <span className="text-muted-foreground text-xs">—</span>}
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </details>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
