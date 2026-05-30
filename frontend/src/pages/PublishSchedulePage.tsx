import { useState } from 'react';
import { format, addDays } from 'date-fns';
import { scheduleApi } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, AlertCircle } from 'lucide-react';

const DEFAULT_DEMAND = [1350,1450,1400,1700,1800,1900,1650,1300,1200,1100,1300,1200,1250,1500,1700,1900,2150,2100,2300,2600,2400,2100,1700,0];

export default function PublishSchedulePage() {
  const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd');
  const [scheduleDate, setScheduleDate] = useState(tomorrow);
  const [committedCapacity, setCommittedCapacity] = useState('900');
  const [hourlyDemand, setHourlyDemand] = useState<string[]>(DEFAULT_DEMAND.map(String));
  const [marketType, setMarketType] = useState<'ENERGY' | 'ANCILLARY'>('ENERGY');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const navigate = useNavigate();

  const updateDemand = (i: number, v: string) =>
    setHourlyDemand(prev => prev.map((d, idx) => idx === i ? v : d));

  const parseAndSubmit = async (publish: boolean) => {
    const committed = parseFloat(committedCapacity);
    if (isNaN(committed) || committed < 0) {
      setStatus({ ok: false, msg: 'Committed capacity must be a valid number' });
      return;
    }
    const parsed = hourlyDemand.map((v, i) => {
      const n = parseFloat(v);
      if (isNaN(n) || n < 0) throw new Error(`Invalid demand for period ${i + 1}`);
      return n;
    });

    setLoading(true);
    setStatus(null);
    try {
      await scheduleApi.create({
        scheduleDate,
        committedCapacityMW: committed,
        hourlyDemand: parsed,
        marketType,
        publish,
      });
      if (publish) {
        setStatus({ ok: true, msg: 'Schedule published — bidding window is now open' });
        navigate(`/nso/bids/${scheduleDate}`);
      } else {
        setStatus({ ok: true, msg: 'Saved as draft' });
      }
    } catch (err: unknown) {
      const apiStatus = (err as { response?: { status?: number } })?.response?.status;
      if (publish && (apiStatus === 400 || apiStatus === 409)) {
        try {
          await scheduleApi.publish(scheduleDate, marketType);
          setStatus({ ok: true, msg: 'Schedule published — bidding window is now open' });
          navigate(`/nso/bids/${scheduleDate}`);
          return;
        } catch (e2: unknown) {
          const msg2 = (e2 as { response?: { data?: { message?: string } } })?.response?.data?.message;
          setStatus({ ok: false, msg: msg2 || 'Failed to publish' });
          setLoading(false);
          return;
        }
      }
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        ?? (err instanceof Error ? err.message : null);
      setStatus({ ok: false, msg: msg || 'Action failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Publish Schedule</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Set the 24-hour demand profile, then publish to open a 30-minute bid window.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Schedule Details</CardTitle>
          <CardDescription>Date, committed capacity, and market type</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="sched-date">Schedule Date</Label>
              <Input
                id="sched-date"
                type="date"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="committed-cap">Committed Capacity (MW)</Label>
              <Input
                id="committed-cap"
                inputMode="decimal"
                value={committedCapacity}
                onChange={(e) => setCommittedCapacity(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Market Type</Label>
              <Select value={marketType} onValueChange={(v) => setMarketType((v ?? 'ENERGY') as 'ENERGY' | 'ANCILLARY')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ENERGY">Energy</SelectItem>
                  <SelectItem value="ANCILLARY">Ancillary</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Hourly Demand (MW)</CardTitle>
          <CardDescription>24 periods — one value per hour</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
            {hourlyDemand.map((d, i) => (
              <div key={i}>
                <p className="text-xs text-muted-foreground text-center mb-1">P{i + 1}</p>
                <Input
                  inputMode="decimal"
                  className="text-center h-8 text-sm px-1"
                  value={d}
                  onChange={(e) => updateDemand(i, e.target.value)}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {status && (
        <Alert className={status.ok ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}>
          {status.ok
            ? <CheckCircle2 className="size-4 text-green-600" />
            : <AlertCircle className="size-4 text-red-600" />}
          <AlertDescription className={status.ok ? 'text-green-800' : 'text-red-800'}>
            {status.msg}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex gap-3">
        <Button variant="outline" disabled={loading} onClick={() => parseAndSubmit(false)}>
          {loading ? 'Saving...' : 'Save Draft'}
        </Button>
        <Button disabled={loading} onClick={() => parseAndSubmit(true)}>
          {loading ? 'Publishing...' : 'Publish & Open Bidding'}
        </Button>
      </div>
    </div>
  );
}
