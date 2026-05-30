import { useEffect, useState } from 'react';
import { plantApi } from '../services/api';
import type { Plant } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, AlertCircle } from 'lucide-react';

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

  if (!plant) return <p className="text-muted-foreground text-sm">Loading...</p>;

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Plant Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">{plant.name}</p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Plant Info</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-1 text-muted-foreground">
          <p>Fuel: <span className="text-foreground font-medium">{plant.fuelType}</span></p>
          <p>Total capacity: <span className="text-foreground font-medium">{plant.totalCapacityMW} MW</span></p>
          <p>Committed (PPA): <span className="text-foreground font-medium">{plant.committedCapacityMW} MW</span></p>
          <p>Market capacity: <span className="text-foreground font-medium">{plant.nonCommittedCapacityMW} MW</span></p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cost Parameters</CardTitle>
          <CardDescription>These values are used to pre-fill your bids</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="energy-cost">Average Energy Cost (Rs/kWh)</Label>
              <Input
                id="energy-cost"
                type="number"
                step="0.01"
                required
                value={avgEnergyCost}
                onChange={(e) => setAvgEnergyCost(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Marginal cost floor — bidding below this reduces profit.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bid-rate">Reference Bid Rate (Rs/kWh)</Label>
              <Input
                id="bid-rate"
                type="number"
                step="0.01"
                value={avgBidRate}
                onChange={(e) => setAvgBidRate(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Your typical bid level. Leave blank to use energy cost.</p>
            </div>

            {status && (
              <Alert className={status.ok ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}>
                {status.ok ? <CheckCircle2 className="size-4 text-green-600" /> : <AlertCircle className="size-4 text-red-600" />}
                <AlertDescription className={status.ok ? 'text-green-800' : 'text-red-800'}>{status.msg}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save Changes'}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
