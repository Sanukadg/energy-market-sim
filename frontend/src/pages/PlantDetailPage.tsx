import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { format, subDays } from 'date-fns';
import { plantApi, reportApi } from '../services/api';
import type { BidParticipationReport, Plant } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loading, Notice, PageHead, PanelHead } from '@/components/console';
import { label, NONE } from '@/lib/format';

const ALL_HOURS = Array.from({ length: 24 }, (_, i) => i + 1);

function today() {
  return new Date().toISOString().slice(0, 10);
}

function pct(n: number, of: number) {
  return of > 0 ? `${Math.round((n / of) * 100)}%` : NONE;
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

  if (!plant) return <Loading />;

  const s = plantStatus(plant);
  const minRate = plant.minBidPercent != null ? (plant.avgEnergyCostPerKwh * (1 + plant.minBidPercent / 100)).toFixed(4) : null;
  const maxRate = plant.maxBidPercent != null ? (plant.avgEnergyCostPerKwh * (1 + plant.maxBidPercent / 100)).toFixed(4) : null;

  const suspended = plant.suspendedDates.filter((d) => d >= today()).sort();

  return (
    <>
      <div className="grid gap-3">
        <Link to="/nso/users" className="link justify-self-start text-sm text-dim">Back to Plants &amp; Users</Link>
        <PageHead title={plant.name} actions={<Badge variant={s.variant}>{s.text}</Badge>} />
      </div>

      {status && <Notice ok={status.ok}>{status.msg}</Notice>}

      <div className="panel split split-7-5">
        <section>
          <PanelHead
            title="Bid Rate Boundaries"
            hint={<>Limit how far a plant's bid rate may deviate from its average energy cost ({plant.avgEnergyCostPerKwh} Rs/kWh)</>}
          />
          <form onSubmit={handleSaveConstraints} className="seam grid gap-5 px-6 py-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="field">
                <label htmlFor="min-pct">Minimum (%)</label>
                <Input id="min-pct" type="number" step="0.01" placeholder="e.g. -20" value={minBidPercent} onChange={(e) => setMinBidPercent(e.target.value)} />
                {minRate && <p className="hint">≈ <span className="m">{minRate}</span> Rs/kWh</p>}
              </div>
              <div className="field">
                <label htmlFor="max-pct">Maximum (%)</label>
                <Input id="max-pct" type="number" step="0.01" placeholder="e.g. 50" value={maxBidPercent} onChange={(e) => setMaxBidPercent(e.target.value)} />
                {maxRate && <p className="hint">≈ <span className="m">{maxRate}</span> Rs/kWh</p>}
              </div>
            </div>
            <p className="hint">Leave a field blank for no limit on that side.</p>

            <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
              <input type="checkbox" className="check" checked={allHours} onChange={(e) => setAllHours(e.target.checked)} />
              Permitted to bid on all 24 hours
            </label>

            {!allHours && (
              <fieldset className="grid grid-cols-6 gap-1 sm:grid-cols-12">
                <legend className="mb-2 text-sm text-dim">Permitted hours</legend>
                {ALL_HOURS.map((h) => (
                  <label
                    key={h}
                    className={`m flex h-9 cursor-pointer items-center justify-center rounded-sm border text-sm has-focus-visible:outline-2 has-focus-visible:outline-signal ${selectedHours.includes(h) ? 'border-signal bg-signal-soft text-signal' : 'text-dim hover:text-ink'}`}
                  >
                    <input type="checkbox" className="sr-only" checked={selectedHours.includes(h)} onChange={() => toggleHour(h)} />
                    {h}
                  </label>
                ))}
              </fieldset>
            )}

            <Button type="submit" disabled={saving} className="justify-self-start">{saving ? 'Saving…' : 'Save Bid Constraints'}</Button>
          </form>
        </section>

        <section>
          <PanelHead title="Plant Info" />
          <dl className="specs seam">
            <div><dt>Fuel</dt><dd>{label(plant.fuelType)}</dd></div>
            <div><dt>Total capacity</dt><dd className="m">{plant.totalCapacityMW} MW</dd></div>
            <div><dt>Committed (PPA)</dt><dd className="m">{plant.committedCapacityMW} MW</dd></div>
            <div><dt>Market capacity</dt><dd className="m">{plant.nonCommittedCapacityMW} MW</dd></div>
            <div><dt>Generation capacity cost</dt><dd className="m">Rs {plant.generationCapacityCostPerDay}/day</dd></div>
            <div><dt>Avg energy cost</dt><dd className="m">{plant.avgEnergyCostPerKwh} Rs/kWh</dd></div>
            <div><dt>Reference bid rate</dt><dd className="m">{plant.avgBidRatePerKwh ?? 'not set'}</dd></div>
            <div><dt>Registered</dt><dd className="m">{new Date(plant.createdAt).toLocaleDateString()}</dd></div>
            {suspended.length > 0 && <div><dt>Suspended on</dt><dd className="m">{suspended.join(', ')}</dd></div>}
          </dl>
        </section>
      </div>

      <section className="panel">
        <PanelHead
          title="Bid Participation Report"
          hint={<>Hours bid on and hours selected (cleared), out of the plant's currently permitted hours ({plant.allowedBidHours.length === 0 ? 'all 24' : plant.allowedBidHours.length} per day)</>}
        >
          <div className="flex flex-wrap items-end gap-2">
            <div className="field">
              <label htmlFor="report-from">From</label>
              <Input id="report-from" type="date" className="w-40" value={reportFrom} onChange={(e) => setReportFrom(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="report-to">To</label>
              <Input id="report-to" type="date" className="w-40" value={reportTo} onChange={(e) => setReportTo(e.target.value)} />
            </div>
            <Button type="button" variant="outline" onClick={loadReport} disabled={reportLoading}>{reportLoading ? 'Loading…' : 'Run Report'}</Button>
          </div>
        </PanelHead>

        {reportError && <div className="px-6 py-4"><Notice ok={false}>{reportError}</Notice></div>}

        {report && (
          <div className="overflow-x-auto">
            <table className="ledger pin">
              <thead>
                <tr><th>Date</th><th className="n">Permitted Hours</th><th className="n">Bid On</th><th className="n">Bid %</th><th className="n">Selected</th><th className="n">Selected %</th></tr>
              </thead>
              <tbody>
                {report.rows.map((r) => (
                  <tr key={r.date}>
                    <td className="m">{r.date}</td>
                    <td className="n">{r.permittedHours}</td>
                    <td className="n">{r.biddedHours}</td>
                    <td className="n text-dim">{pct(r.biddedHours, r.permittedHours)}</td>
                    <td className="n">{r.selectedHours}</td>
                    <td className="n text-dim">{pct(r.selectedHours, r.permittedHours)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td className="n">{report.totals.permittedHours}</td>
                  <td className="n">{report.totals.biddedHours}</td>
                  <td className="n">{pct(report.totals.biddedHours, report.totals.permittedHours)}</td>
                  <td className="n">{report.totals.selectedHours}</td>
                  <td className="n">{pct(report.totals.selectedHours, report.totals.permittedHours)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
