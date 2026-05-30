import { create } from 'zustand';
import type { Schedule, ClearingResult } from '../types';
import { scheduleApi, clearingApi } from '../services/api';
import type { MarketType } from '../types';

interface MarketStore {
  currentSchedule: Schedule | null;
  clearingResults: ClearingResult | null;
  loadSchedule: (date: string, marketType?: MarketType) => Promise<void>;
  loadClearingResults: (date: string, marketType?: MarketType) => Promise<void>;
}

export const useMarketStore = create<MarketStore>((set) => ({
  currentSchedule: null,
  clearingResults: null,

  loadSchedule: async (date, marketType = 'ENERGY') => {
    const schedule = await scheduleApi.get(date, marketType);
    set({ currentSchedule: schedule });
  },

  loadClearingResults: async (date, marketType = 'ENERGY') => {
    const clearingResults = await clearingApi.getResults(date, marketType);
    set({ clearingResults });
  },
}));
