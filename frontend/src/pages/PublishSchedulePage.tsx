import { useState } from 'react';
import { format, addDays } from 'date-fns';
import { scheduleApi } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Notice, PageHead } from '@/components/console';
import MarketDay, { HourInputs } from '@/components/MarketDay';
import { demandHours } from '@/lib/market';
import { label } from '@/lib/format';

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
        setStatus({ ok: true, msg: 'Schedule published, bidding window is now open' });
        navigate(`/nso/bids/${scheduleDate}`);
      } else {
        setStatus({ ok: true, msg: 'Saved as draft' });
      }
    } catch (err: unknown) {
      const apiStatus = (err as { response?: { status?: number } })?.response?.status;
      if (publish && (apiStatus === 400 || apiStatus === 409)) {
        try {
          await scheduleApi.publish(scheduleDate, marketType);
          setStatus({ ok: true, msg: 'Schedule published, bidding window is now open' });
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
    <>
      <PageHead
        title="Publish Schedule"
        actions={
          <>
            <Button variant="outline" disabled={loading} onClick={() => parseAndSubmit(false)}>{loading ? 'Saving…' : 'Save Draft'}</Button>
            <Button disabled={loading} onClick={() => parseAndSubmit(true)}>{loading ? 'Publishing…' : 'Publish & Open Bidding'}</Button>
          </>
        }
      >
        <p>Set the 24-hour demand profile, then publish to open a 30-minute bid window.</p>
      </PageHead>

      {status && <Notice ok={status.ok}>{status.msg}</Notice>}

      <section className="panel">
        <div className="grid gap-4 px-6 py-5 sm:grid-cols-3">
          <div className="field">
            <label htmlFor="sched-date">Schedule Date</label>
            <Input id="sched-date" type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="committed-cap">Committed Capacity (MW)</label>
            <Input id="committed-cap" inputMode="decimal" value={committedCapacity} onChange={(e) => setCommittedCapacity(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="market-type">Market Type</label>
            <Select value={marketType} onValueChange={(v) => setMarketType((v ?? 'ENERGY') as 'ENERGY' | 'ANCILLARY')}>
              <SelectTrigger id="market-type"><SelectValue>{(v: string) => label(v)}</SelectValue></SelectTrigger>
              <SelectContent>
                <SelectItem value="ENERGY">Energy</SelectItem>
                <SelectItem value="ANCILLARY">Ancillary</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <MarketDay hours={demandHours(hourlyDemand, committedCapacity)} />
        <div className="border-t-0!">
          <h2 className="max-w-none px-6 pb-3 text-base!">Hourly Demand (MW), one value per hour</h2>
          <HourInputs idPrefix="demand" values={hourlyDemand} onChange={updateDemand} />
        </div>
      </section>
    </>
  );
}
