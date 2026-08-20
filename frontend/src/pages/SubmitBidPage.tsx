import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { format, addDays } from 'date-fns';
import { useBidStore } from '../stores/bidStore';
import { plantApi, marketApi, scheduleApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { Plant, BidWindowStatus, Schedule } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlarmClock, CheckCircle2, AlertCircle } from 'lucide-react';

function formatCountdown(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Submit Bids</h1>
        <p className="text-muted-foreground text-sm mt-1">Date: {date}</p>
      </div>

      {/* Disabled/suspended status */}
      {!canBid && (
        <Alert className="border-red-300 bg-red-50">
          <AlertCircle className="size-4 text-red-600" />
          <AlertTitle className="text-red-800">{isDisabled ? 'Plant disabled' : 'Plant suspended'}</AlertTitle>
          <AlertDescription className="text-red-700">
            {isDisabled
              ? 'This plant has been disabled by the NSO admin and cannot submit bids until re-enabled.'
              : `This plant is suspended on ${date} and cannot submit bids for this date.`}
          </AlertDescription>
        </Alert>
      )}

      {/* Window status */}
      {windowOpen ? (
        <Alert className="border-green-300 bg-green-50">
          <AlarmClock className="size-4 text-green-600" />
          <AlertTitle className="text-green-800">Bid window open</AlertTitle>
          <AlertDescription className="text-green-700 font-mono text-lg font-bold">
            {formatCountdown(countdown)} remaining
          </AlertDescription>
        </Alert>
      ) : (
        <Alert className="border-amber-300 bg-amber-50">
          <AlarmClock className="size-4 text-amber-600" />
          <AlertTitle className="text-amber-800">Window closed</AlertTitle>
          <AlertDescription className="text-amber-700">{windowStatus?.message}</AlertDescription>
        </Alert>
      )}

      {/* Plant info + quick fill */}
      {plant && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Quick Fill</CardTitle>
            <CardDescription className="text-xs">
              Max capacity: {maxCapacity} MW · Energy cost floor: {plant.avgEnergyCostPerKwh} Rs/kWh
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fillAllBids(maxCapacity, plant.avgEnergyCostPerKwh)}
            >
              Marginal cost — {plant.avgEnergyCostPerKwh} Rs/kWh
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!plant.avgBidRatePerKwh}
              onClick={() => plant.avgBidRatePerKwh && fillAllBids(maxCapacity, plant.avgBidRatePerKwh)}
            >
              Reference rate — {plant.avgBidRatePerKwh ?? 'not set'} Rs/kWh
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Bid table */}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead className="text-right">Published Demand (MW)</TableHead>
                  <TableHead className="text-right">Published Market Cap. (MW)</TableHead>
                  <TableHead>Bidding</TableHead>
                  <TableHead>Reason (if not bidding)</TableHead>
                  <TableHead className="text-right">Capacity (MW)</TableHead>
                  <TableHead className="text-right">Rate (Rs/kWh)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleBids.map((b) => (
                  <TableRow key={b.period} className={b.isBidding ? '' : 'opacity-60'}>
                    <TableCell className="font-medium">{b.period}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {slotsByPeriod.get(b.period)?.totalDemandMW ?? '—'}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {slotsByPeriod.get(b.period)?.marketCapacityMW ?? '—'}
                    </TableCell>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={b.isBidding}
                        onChange={(e) => setDraftBid(b.period, { isBidding: e.target.checked })}
                        className="size-4 cursor-pointer accent-primary"
                      />
                    </TableCell>
                    <TableCell>
                      {!b.isBidding && (
                        <Select
                          value={b.reasonCode || ''}
                          onValueChange={(v) => setDraftBid(b.period, { reasonCode: (v ?? undefined) as typeof b.reasonCode })}
                        >
                          <SelectTrigger className="h-7 text-xs w-40">
                            <SelectValue placeholder="Select reason" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="EMERGENCY_REPAIR">Emergency Repair</SelectItem>
                            <SelectItem value="UNDER_OVERHAUL">Under Overhaul</SelectItem>
                            <SelectItem value="FUEL_SHORTAGE">Fuel Shortage</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {b.isBidding && (
                        <Input
                          type="number"
                          className="h-7 w-24 text-right text-sm ml-auto"
                          max={maxCapacity}
                          value={b.bidCapacityMW}
                          onChange={(e) => setDraftBid(b.period, { bidCapacityMW: +e.target.value })}
                        />
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {b.isBidding && (
                        <Input
                          type="number"
                          step="0.01"
                          className="h-7 w-24 text-right text-sm ml-auto"
                          value={b.bidRatePerKwh}
                          onChange={(e) => setDraftBid(b.period, { bidRatePerKwh: +e.target.value })}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {status && (
          <Alert className={`mt-3 ${status.ok ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
            {status.ok
              ? <CheckCircle2 className="size-4 text-green-600" />
              : <AlertCircle className="size-4 text-red-600" />}
            <AlertDescription className={status.ok ? 'text-green-800' : 'text-red-800'}>{status.msg}</AlertDescription>
          </Alert>
        )}

        <div className="flex items-center gap-3 mt-4">
          <Button type="submit" disabled={loading || !windowOpen || !canBid}>
            {loading ? 'Submitting...' : !canBid ? (isDisabled ? 'Plant Disabled' : 'Plant Suspended') : windowOpen ? 'Submit Bids' : 'Window Closed'}
          </Button>
          {!windowOpen && (
            <Badge variant="secondary">Bidding is currently closed for {date}</Badge>
          )}
        </div>
      </form>
    </div>
  );
}
