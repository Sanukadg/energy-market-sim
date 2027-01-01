import { useEffect, useState } from 'react';
import { plantApi } from '../services/api';
import type { Plant } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loading, Notice, PageHead, PanelHead } from '@/components/console';
import { label } from '@/lib/format';

export default function PlantSettingsPage() {
  const [plant, setPlant] = useState<Plant | null>(null);
  const [avgEnergyCost, setAvgEnergyCost] = useState('');
  const [avgBidRate, setAvgBidRate] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    plantApi.getOwn().then((p) => {
      setPlant(p);
      setAvgEnergyCost(String(p.avgEnergyCostPerKwh));
      setAvgBidRate(p.avgBidRatePerKwh != null ? String(p.avgBidRatePerKwh) : '');
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const updated = await plantApi.updateOwn({
        avgEnergyCostPerKwh: +avgEnergyCost,
        avgBidRatePerKwh: avgBidRate ? +avgBidRate : undefined,
      });
      setPlant(updated);
      setStatus({ ok: true, msg: 'Plant details updated' });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatus({ ok: false, msg: msg || 'Update failed' });
    } finally {
      setLoading(false);
    }
  };

  if (!plant) return <Loading />;

  return (
    <>
      <PageHead title="Plant Settings"><p>{plant.name}</p></PageHead>

      <div className="panel split split-7-5">
        <section>
          <PanelHead title="Cost Parameters" hint="These values are used to pre-fill your bids" />
          <form onSubmit={handleSave} className="seam grid max-w-md gap-5 px-6 py-6">
            <div className="field">
              <label htmlFor="energy-cost">Average Energy Cost (Rs/kWh)</label>
              <Input id="energy-cost" type="number" step="0.01" required aria-describedby="energy-cost-hint" value={avgEnergyCost} onChange={(e) => setAvgEnergyCost(e.target.value)} />
              <p id="energy-cost-hint" className="hint">Marginal cost floor. Bidding below this reduces profit.</p>
            </div>
            <div className="field">
              <label htmlFor="bid-rate">Reference Bid Rate (Rs/kWh)</label>
              <Input id="bid-rate" type="number" step="0.01" aria-describedby="bid-rate-hint" value={avgBidRate} onChange={(e) => setAvgBidRate(e.target.value)} />
              <p id="bid-rate-hint" className="hint">Your typical bid level. Leave blank to use energy cost.</p>
            </div>
            {status && <Notice ok={status.ok}>{status.msg}</Notice>}
            <Button type="submit" disabled={loading} className="justify-self-start">{loading ? 'Saving…' : 'Save Changes'}</Button>
          </form>
        </section>
        <section>
          <PanelHead title="Plant Info" />
          <dl className="specs seam">
            <div><dt>Fuel</dt><dd>{label(plant.fuelType)}</dd></div>
            <div><dt>Total capacity</dt><dd className="m">{plant.totalCapacityMW} MW</dd></div>
            <div><dt>Committed (PPA)</dt><dd className="m">{plant.committedCapacityMW} MW</dd></div>
            <div><dt>Market capacity</dt><dd className="m">{plant.nonCommittedCapacityMW} MW</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}
