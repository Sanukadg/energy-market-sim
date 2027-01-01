import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { format, addDays } from 'date-fns';
import { useBidStore } from '../stores/bidStore';
import { plantApi, marketApi, scheduleApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { Plant, BidWindowStatus, Schedule } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Notice, PageHead, PanelHead } from '@/components/console';
import MarketDay from '@/components/MarketDay';
import { scheduleHours } from '@/lib/market';
import { fmt, formatCountdown, label } from '@/lib/format';

export default function SubmitBidPage() {
  const { date: paramDate } = useParams<{ date: string }>();
  const date = paramDate || format(addDays(new Date(), 1), 'yyyy-MM-dd');
  const { plantId } = useAuthStore();
  const { draftBids, setDraftBid, fillAllBids, submitBids, loadSubmitted, initDraft, submittedBid } = useBidStore();
  const [plant, setPlant] = useState<Plant | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [windowStatus, setWindowStatus] = useState<BidWindowStatus | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const autoFilledRef = useRef(false);

  useEffect(() => {
    autoFilledRef.current = false;
    setPlant(null);
    setSchedule(null);
    initDraft();
    loadSubmitted(date);
    if (plantId) plantApi.get(plantId).then(setPlant);
    scheduleApi.get(date).then(setSchedule).catch(() => setSchedule(null));
    marketApi.bidWindow(date).then(setWindowStatus).catch(() => setWindowStatus(null));
    const timer = setInterval(() => {
      marketApi.bidWindow(date).then(setWindowStatus).catch(() => {});
    }, 30000);
    return () => clearInterval(timer);
  }, [date, plantId]);

  useEffect(() => {
    if (!windowStatus?.open || windowStatus.secondsRemaining <= 0) {
      setCountdown(0);
      return;
    }
    setCountdown(windowStatus.secondsRemaining);
    const t = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [windowStatus]);

  useEffect(() => {
    if (!plant || autoFilledRef.current) return;
    autoFilledRef.current = true;
    if (!submittedBid) {
      initDraft(plant.allowedBidHours);
      const rate = plant.avgBidRatePerKwh ?? plant.avgEnergyCostPerKwh;
      fillAllBids(plant.nonCommittedCapacityMW, rate);
    }
  }, [plant]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (windowStatus && !windowStatus.open) {
      setStatus({ ok: false, msg: 'Bid window is closed' });
      return;
    }
    if (!canBid) {
      setStatus({ ok: false, msg: 'This plant cannot submit bids right now' });
      return;
    }
    setLoading(true);
    setStatus(null);
    try {
      await submitBids(date);
      setStatus({ ok: true, msg: 'Bids submitted successfully' });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatus({ ok: false, msg: msg || 'Submission failed' });
    } finally {
      setLoading(false);
    }
  };

  const maxCapacity = plant?.nonCommittedCapacityMW ?? 0;
  const windowOpen = windowStatus?.open ?? false;
  const slotsByPeriod = new Map(schedule?.hourlySlots.map((s) => [s.period, s]));
  const isDisabled = !!plant && !plant.active;
  const isSuspended = !!plant?.suspendedDates.includes(date);
  const canBid = !isDisabled && !isSuspended;
  const allowedHours = plant?.allowedBidHours ?? [];
  const isHourAllowed = (period: number) => allowedHours.length === 0 || allowedHours.includes(period);
  const visibleBids = draftBids.filter((b) => isHourAllowed(b.period));

  const draftByPeriod = new Map(draftBids.map((b) => [b.period, b]));

  return (
    <>
      <PageHead
        title="Submit Bids"
        actions={
          <div className="sm:text-right">
            <p className="text-sm text-dim">{windowOpen ? 'Bid window open' : 'Window closed'}</p>
            {windowOpen && <p><span className="m text-3xl leading-tight">{formatCountdown(countdown)}</span> <span className="text-sm text-dim">remaining</span></p>}
          </div>
        }
      >
        <p>Date: <span className="m">{date}</span></p>
      </PageHead>

      {!canBid && (
        <Notice ok={false} title={isDisabled ? 'Plant disabled' : 'Plant suspended'}>
          {isDisabled
            ? 'This plant has been disabled by the NSO admin and cannot submit bids until re-enabled.'
            : `This plant is suspended on ${date} and cannot submit bids for this date.`}
        </Notice>
      )}
      {!windowOpen && windowStatus?.message && <Notice title="Window closed">{windowStatus.message}</Notice>}

      {schedule && (
        <section className="panel">
          <MarketDay
            offeredLabel="Your offer"
            hours={scheduleHours(schedule.hourlySlots).map((h) => {
              const b = draftByPeriod.get(h.period);
              return { ...h, offered: b?.isBidding ? b.bidCapacityMW : 0 };
            })}
          />
        </section>
      )}

      <form onSubmit={handleSubmit} className="panel overflow-clip!">
        {plant && (
          <PanelHead
            title="Quick Fill"
            hint={<>Max capacity: <span className="m">{maxCapacity}</span> MW<br />Energy cost floor: <span className="m">{plant.avgEnergyCostPerKwh}</span> Rs/kWh</>}
          >
            <Button type="button" variant="outline" onClick={() => fillAllBids(maxCapacity, plant.avgEnergyCostPerKwh)}>
              Marginal cost, {plant.avgEnergyCostPerKwh} Rs/kWh
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!plant.avgBidRatePerKwh}
              onClick={() => plant.avgBidRatePerKwh && fillAllBids(maxCapacity, plant.avgBidRatePerKwh)}
            >
              Reference rate, {plant.avgBidRatePerKwh ? `${plant.avgBidRatePerKwh} Rs/kWh` : 'not set'}
            </Button>
          </PanelHead>
        )}
        <div className="overflow-x-auto">
          <table className="ledger pin">
            <thead>
              <tr>
                <th>Period</th>
                <th>Bidding</th>
                <th className="n">Capacity (MW)</th>
                <th className="n">Rate (Rs/kWh)</th>
                <th>Reason (if not bidding)</th>
                <th className="n">Published Demand (MW)</th>
                <th className="n">Published Market Cap. (MW)</th>
              </tr>
            </thead>
            <tbody>
              {visibleBids.map((b) => (
                <tr key={b.period} className={b.isBidding ? undefined : 'off'}>
                  <td className="m">{b.period}</td>
                  <td>
                    <input
                      type="checkbox"
                      className="check block"
                      aria-label={`Bid in period ${b.period}`}
                      checked={b.isBidding}
                      onChange={(e) => setDraftBid(b.period, { isBidding: e.target.checked })}
                    />
                  </td>
                  <td className="n">
                    {b.isBidding && (
                      <Input
                        type="number"
                        aria-label={`Capacity in MW, period ${b.period}`}
                        className="ml-auto h-8 w-28 text-right"
                        max={maxCapacity}
                        value={b.bidCapacityMW}
                        onChange={(e) => setDraftBid(b.period, { bidCapacityMW: +e.target.value })}
                      />
                    )}
                  </td>
                  <td className="n">
                    {b.isBidding && (
                      <Input
                        type="number"
                        step="0.01"
                        aria-label={`Rate in Rs/kWh, period ${b.period}`}
                        className="ml-auto h-8 w-28 text-right"
                        value={b.bidRatePerKwh}
                        onChange={(e) => setDraftBid(b.period, { bidRatePerKwh: +e.target.value })}
                      />
                    )}
                  </td>
                  <td>
                    {!b.isBidding && (
                      <Select
                        value={b.reasonCode || ''}
                        onValueChange={(v) => setDraftBid(b.period, { reasonCode: (v ?? undefined) as typeof b.reasonCode })}
                      >
                        <SelectTrigger size="sm" className="w-48" aria-label={`Reason for not bidding, period ${b.period}`}>
                          <SelectValue placeholder="Select reason">{(v: string) => (v ? label(v) : 'Select reason')}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="EMERGENCY_REPAIR">Emergency Repair</SelectItem>
                          <SelectItem value="UNDER_OVERHAUL">Under Overhaul</SelectItem>
                          <SelectItem value="FUEL_SHORTAGE">Fuel Shortage</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </td>
                  <td className="n text-dim">{fmt(slotsByPeriod.get(b.period)?.totalDemandMW)}</td>
                  <td className="n text-dim">{fmt(slotsByPeriod.get(b.period)?.marketCapacityMW)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="panel-head sticky bottom-0 z-10 bg-paper-2">
          <div className="min-w-0 flex-1">
            {status ? <Notice ok={status.ok}>{status.msg}</Notice> : !windowOpen && <p className="text-sm text-dim">Bidding is currently closed for {date}</p>}
          </div>
          <Button type="submit" disabled={loading || !windowOpen || !canBid}>
            {loading ? 'Submitting…' : !canBid ? (isDisabled ? 'Plant Disabled' : 'Plant Suspended') : windowOpen ? 'Submit Bids' : 'Window Closed'}
          </Button>
        </div>
      </form>
    </>
  );
}
