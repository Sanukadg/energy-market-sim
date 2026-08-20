import { create } from 'zustand';
import { bidApi } from '../services/api';
import type { BidSubmission, HourlyBid, MarketType } from '../types';

export interface HourlyBidDraft {
  period: number;
  isBidding: boolean;
  reasonCode?: string;
  bidCapacityMW: number;
  bidRatePerKwh: number;
}

interface BidStore {
  draftBids: HourlyBidDraft[];
  submittedBid: BidSubmission | null;
  initDraft: (allowedBidHours?: number[]) => void;
  setDraftBid: (period: number, data: Partial<HourlyBidDraft>) => void;
  fillAllBids: (capacityMW: number, ratePerKwh: number) => void;
  submitBids: (date: string, marketType?: MarketType) => Promise<void>;
  loadSubmitted: (date: string, marketType?: MarketType) => Promise<void>;
}

const isHourAllowed = (allowedBidHours: number[] | undefined, period: number) =>
  !allowedBidHours || allowedBidHours.length === 0 || allowedBidHours.includes(period);

const defaultDraft = (allowedBidHours?: number[]): HourlyBidDraft[] =>
  Array.from({ length: 24 }, (_, i) => {
    const period = i + 1;
    const allowed = isHourAllowed(allowedBidHours, period);
    return {
      period,
      isBidding: allowed,
      reasonCode: allowed ? undefined : 'NOT_PERMITTED',
      bidCapacityMW: 0,
      bidRatePerKwh: 0,
    };
  });

export const useBidStore = create<BidStore>((set, get) => ({
  draftBids: defaultDraft(),
  submittedBid: null,

  initDraft: (allowedBidHours) => set({ draftBids: defaultDraft(allowedBidHours) }),

  setDraftBid: (period, data) => {
    set({
      draftBids: get().draftBids.map((b) =>
        b.period === period ? { ...b, ...data } : b
      ),
    });
  },

  fillAllBids: (capacityMW, ratePerKwh) => {
    set({
      draftBids: get().draftBids.map((b) =>
        b.reasonCode === 'NOT_PERMITTED'
          ? b
          : {
              ...b,
              isBidding: true,
              bidCapacityMW: capacityMW,
              bidRatePerKwh: ratePerKwh,
              reasonCode: undefined,
            }
      ),
    });
  },

  submitBids: async (date, marketType = 'ENERGY') => {
    const slots: HourlyBid[] = get().draftBids.map((b) => ({
      period: b.period,
      isBidding: b.isBidding,
      reasonCode: b.isBidding ? undefined : (b.reasonCode as HourlyBid['reasonCode']),
      bidCapacityMW: b.isBidding ? b.bidCapacityMW : undefined,
      bidRatePerKwh: b.isBidding ? b.bidRatePerKwh : undefined,
    }));
    const submittedBid = await bidApi.submit({ bidDate: date, marketType, slots });
    set({ submittedBid });
  },

  loadSubmitted: async (date, marketType = 'ENERGY') => {
    try {
      const submittedBid = await bidApi.getOwn(date, marketType);
      set({
        submittedBid,
        draftBids: submittedBid.hourlyBids.map((b) => ({
          period: b.period,
          isBidding: b.isBidding,
          reasonCode: b.reasonCode,
          bidCapacityMW: b.bidCapacityMW ?? 0,
          bidRatePerKwh: b.bidRatePerKwh ?? 0,
        })),
      });
    } catch {
      set({ submittedBid: null });
    }
  },
}));
