import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { format, subDays } from 'date-fns';
import { plantApi, reportApi } from '../services/api';
import type { BidParticipationReport, Plant } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';

const ALL_HOURS = Array.from({ length: 24 }, (_, i) => i + 1);

function today() {
  return new Date().toISOString().slice(0, 10);
}

function pct(n: number, of: number) {
  return of > 0 ? `${Math.round((n / of) * 100)}%` : '—';
}

function plantStatus(plant: Plant): { text: string; variant: 'default' | 'secondary' | 'destructive' } {
  if (!plant.active) return { text: 'Disabled', variant: 'destructive' };
  const t = today();
  const upcoming = plant.suspendedDates.filter((d) => d >= t);
  if (upcoming.length > 0) {
    return { text: `Suspended on ${upcoming.length} date${upcoming.length > 1 ? 's' : ''}`, variant: 'secondary' };
  }
  return { text: 'Active', variant: 'default' };
}

export default function PlantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [plant, setPlant] = useState<Plant | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const [minBidPercent, setMinBidPercent] = useState('');
  const [maxBidPercent, setMaxBidPercent] = useState('');
  const [allHours, setAllHours] = useState(true);
  const [selectedHours, setSelectedHours] = useState<number[]>([]);

  const [reportFrom, setReportFrom] = useState(format(subDays(new Date(), 6), 'yyyy-MM-dd'));
  const [reportTo, setReportTo] = useState(today());
  const [report, setReport] = useState<BidParticipationReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const load = () => {
    if (!id) return;
    plantApi.get(id).then((p) => {
      setPlant(p);
      setMinBidPercent(p.minBidPercent != null ? String(p.minBidPercent) : '');
      setMaxBidPercent(p.maxBidPercent != null ? String(p.maxBidPercent) : '');
      setAllHours(p.allowedBidHours.length === 0);
      setSelectedHours(p.allowedBidHours);
    });
  };

  useEffect(() => { load(); }, [id]);

  const loadReport = () => {
    if (!id) return;
    setReportLoading(true);
    setReportError(null);
    reportApi.bidParticipation(id, reportFrom, reportTo)
      .then(setReport)
      .catch((err: unknown) => {
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        setReportError(msg || 'Failed to load report');
        setReport(null);
      })
      .finally(() => setReportLoading(false));
  };

  useEffect(() => { loadReport(); }, [id]);

  const toggleHour = (h: number) => {
    setSelectedHours((prev) => prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h].sort((a, b) => a - b));
  };

  const handleSaveConstraints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    if (!allHours && selectedHours.length === 0) {
      setStatus({ ok: false, msg: 'Select at least one hour, or permit all 24' });
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      const updated = await plantApi.updateBidConstraints(id, {
        minBidPercent: minBidPercent ? +minBidPercent : null,
        maxBidPercent: maxBidPercent ? +maxBidPercent : null,
        allowedBidHours: allHours ? [] : selectedHours,
      });
      setPlant(updated);
      setStatus({ ok: true, msg: 'Bid constraints updated' });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatus({ ok: false, msg: msg || 'Failed to update bid constraints' });
    } finally {
      setSaving(false);
    }
  };

  if (!plant) return <p className="text-muted-foreground text-sm">Loading...</p>;

  const s = plantStatus(plant);
  const minRate = plant.minBidPercent != null ? (plant.avgEnergyCostPerKwh * (1 + plant.minBidPercent / 100)).toFixed(4) : null;
  const maxRate = plant.maxBidPercent != null ? (plant.avgEnergyCostPerKwh * (1 + plant.maxBidPercent / 100)).toFixed(4) : null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Link to="/nso/users" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
          <ArrowLeft className="size-3.5" /> Back to Plants &amp; Users
        </Link>
        <div className="flex items-center gap-2 mt-2">
          <h1 className="text-2xl font-bold tracking-tight">{plant.name}</h1>
          <Badge variant={s.variant} className="text-xs">{s.text}</Badge>
        </div>
      </div>

      {status && (
        <Alert className={status.ok ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}>
          {status.ok ? <CheckCircle2 className="size-4 text-green-600" /> : <AlertCircle className="size-4 text-red-600" />}
          <AlertDescription className={status.ok ? 'text-green-800' : 'text-red-800'}>{status.msg}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Plant Info</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-1 text-muted-foreground">
          <p>Fuel: <span className="text-foreground font-medium">{plant.fuelType}</span></p>
          <p>Total capacity: <span className="text-foreground font-medium">{plant.totalCapacityMW} MW</span></p>
          <p>Committed (PPA): <span className="text-foreground font-medium">{plant.committedCapacityMW} MW</span></p>
          <p>Market capacity: <span className="text-foreground font-medium">{plant.nonCommittedCapacityMW} MW</span></p>
          <p>Generation capacity cost: <span className="text-foreground font-medium">Rs {plant.generationCapacityCostPerDay}/day</span></p>
          <p>Avg energy cost: <span className="text-foreground font-medium">{plant.avgEnergyCostPerKwh} Rs/kWh</span></p>
          <p>Reference bid rate: <span className="text-foreground font-medium">{plant.avgBidRatePerKwh ?? 'not set'}</span></p>
          <p>Registered: <span className="text-foreground font-medium">{new Date(plant.createdAt).toLocaleDateString()}</span></p>
          {plant.suspendedDates.filter((d) => d >= today()).length > 0 && (
            <p>Suspended on: <span className="text-foreground font-medium">
              {plant.suspendedDates.filter((d) => d >= today()).sort().join(', ')}
            </span></p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bid Rate Boundaries</CardTitle>
          <CardDescription>Limit how far a plant's bid rate may deviate from its average energy cost ({plant.avgEnergyCostPerKwh} Rs/kWh)</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveConstraints} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="min-pct">Minimum (%)</Label>
                <Input
                  id="min-pct"
                  type="number"
                  step="0.01"
                  placeholder="e.g. -20"
                  value={minBidPercent}
                  onChange={(e) => setMinBidPercent(e.target.value)}
                />
                {minRate && <p className="text-xs text-muted-foreground">≈ {minRate} Rs/kWh</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="max-pct">Maximum (%)</Label>
                <Input
                  id="max-pct"
                  type="number"
                  step="0.01"
                  placeholder="e.g. 50"
                  value={maxBidPercent}
                  onChange={(e) => setMaxBidPercent(e.target.value)}
                />
                {maxRate && <p className="text-xs text-muted-foreground">≈ {maxRate} Rs/kWh</p>}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Leave a field blank for no limit on that side.</p>

            <div className="space-y-2">
              <Label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={allHours}
                  onChange={(e) => setAllHours(e.target.checked)}
                />
                Permitted to bid on all 24 hours
              </Label>

              {!allHours && (
                <div className="grid grid-cols-6 gap-1.5 pt-1">
                  {ALL_HOURS.map((h) => (
                    <label
                      key={h}
                      className={`flex items-center justify-center gap-1 text-xs rounded-md border px-2 py-1 cursor-pointer ${selectedHours.includes(h) ? 'bg-primary text-primary-foreground border-primary' : ''}`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={selectedHours.includes(h)}
                        onChange={() => toggleHour(h)}
                      />
                      {h}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Bid Constraints'}</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bid Participation Report</CardTitle>
          <CardDescription>
            Hours bid on and hours selected (cleared), out of the plant's currently permitted hours ({plant.allowedBidHours.length === 0 ? 'all 24' : plant.allowedBidHours.length} per day)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="report-from">From</Label>
              <Input id="report-from" type="date" className="h-8" value={reportFrom} onChange={(e) => setReportFrom(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="report-to">To</Label>
              <Input id="report-to" type="date" className="h-8" value={reportTo} onChange={(e) => setReportTo(e.target.value)} />
            </div>
            <Button type="button" size="sm" onClick={loadReport} disabled={reportLoading}>
              {reportLoading ? 'Loading...' : 'Run Report'}
            </Button>
          </div>

          {reportError && (
            <Alert className="border-red-300 bg-red-50">
              <AlertCircle className="size-4 text-red-600" />
              <AlertDescription className="text-red-800">{reportError}</AlertDescription>
            </Alert>
          )}

          {report && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Permitted Hours</TableHead>
                    <TableHead className="text-right">Bid On</TableHead>
                    <TableHead className="text-right">Bid %</TableHead>
                    <TableHead className="text-right">Selected</TableHead>
                    <TableHead className="text-right">Selected %</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.rows.map((r) => (
                    <TableRow key={r.date}>
                      <TableCell className="font-medium">{r.date}</TableCell>
                      <TableCell className="text-right">{r.permittedHours}</TableCell>
                      <TableCell className="text-right">{r.biddedHours}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{pct(r.biddedHours, r.permittedHours)}</TableCell>
                      <TableCell className="text-right">{r.selectedHours}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{pct(r.selectedHours, r.permittedHours)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="font-semibold">
                    <TableCell>Total</TableCell>
                    <TableCell className="text-right">{report.totals.permittedHours}</TableCell>
                    <TableCell className="text-right">{report.totals.biddedHours}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{pct(report.totals.biddedHours, report.totals.permittedHours)}</TableCell>
                    <TableCell className="text-right">{report.totals.selectedHours}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{pct(report.totals.selectedHours, report.totals.permittedHours)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
