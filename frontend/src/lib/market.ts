import type { BidSubmission, DemandSlot } from '../types';

export interface DayHour {
  period: number;
  demand: number;
  committed: number;
  market: number;
  offered?: number;
  cleared?: number;
  price?: number;
}

/** Total MW offered in each period, across every plant bidding that hour. */
export function offeredMW(bids: BidSubmission[]) {
  const total = new Map<number, number>();
  for (const bid of bids) {
    for (const h of bid.hourlyBids) {
      if (h.isBidding) total.set(h.period, (total.get(h.period) ?? 0) + (h.bidCapacityMW ?? 0));
    }
  }
  return total;
}

export function demandHours(values: string[], committed: string): DayHour[] {
  const c = parseFloat(committed) || 0;
  return values.map((v, i) => {
    const d = parseFloat(v) || 0;
    return { period: i + 1, demand: d, committed: c, market: Math.max(0, d - c) };
  });
}

export function scheduleHours(slots: DemandSlot[]): DayHour[] {
  return slots.map((s) => ({
    period: s.period, demand: s.totalDemandMW, committed: s.committedCapacityMW, market: s.marketCapacityMW,
  }));
}
