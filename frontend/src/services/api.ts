import axios from 'axios';
import type {
  AuthResponse, BidSubmission, ClearingResult, DailyReport, MarketType,
  MonthlyReport, Plant, Schedule, TrendDataPoint, AiInsight,
  UserAccount, BidWindowStatus, MarketCostComparison, FuelType, BidParticipationReport,
} from '../types';

const api = axios.create({ baseURL: '/api/v1' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: (username: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { username, password }).then(r => r.data),
  registerPlant: (data: {
    plantName: string; fuelType: FuelType; totalCapacityMW: number;
    committedCapacityMW: number; avgEnergyCostPerKwh: number;
    operatorUsername: string; operatorPassword: string;
  }) => api.post<AuthResponse>('/auth/register-plant', data).then(r => r.data),
};

export const userApi = {
  list: () => api.get<UserAccount[]>('/users').then(r => r.data),
  create: (data: { username: string; password: string; role: string; plantId?: string }) =>
    api.post<UserAccount>('/users', data).then(r => r.data),
};

export const plantApi = {
  list: () => api.get<Plant[]>('/plants').then(r => r.data),
  listAll: () => api.get<Plant[]>('/plants/all').then(r => r.data),
  get: (id: string) => api.get<Plant>(`/plants/${id}`).then(r => r.data),
  getOwn: () => api.get<Plant>('/plants/me').then(r => r.data),
  updateOwn: (data: { avgEnergyCostPerKwh?: number; avgBidRatePerKwh?: number }) =>
    api.put<Plant>('/plants/me', data).then(r => r.data),
  disable: (id: string) => api.patch<Plant>(`/plants/${id}/disable`).then(r => r.data),
  enable: (id: string) => api.patch<Plant>(`/plants/${id}/enable`).then(r => r.data),
  suspend: (id: string, dates: string[]) =>
    api.patch<Plant>(`/plants/${id}/suspend`, { dates }).then(r => r.data),
  unsuspend: (id: string, dates?: string[]) =>
    api.patch<Plant>(`/plants/${id}/unsuspend`, dates ? { dates } : {}).then(r => r.data),
  updateBidConstraints: (id: string, data: { minBidPercent: number | null; maxBidPercent: number | null; allowedBidHours: number[] }) =>
    api.patch<Plant>(`/plants/${id}/bid-constraints`, data).then(r => r.data),
};

export const scheduleApi = {
  create: (data: { scheduleDate: string; committedCapacityMW: number; hourlyDemand: number[]; marketType?: MarketType; publish?: boolean }) =>
    api.post<Schedule>('/schedules', data).then(r => r.data),
  get: (date: string, marketType: MarketType = 'ENERGY') =>
    api.get<Schedule>(`/schedules/${date}`, { params: { marketType } }).then(r => r.data),
  list: (page = 0, size = 5) => api.get<import('../types').PaginatedResponse<Schedule>>('/schedules', { params: { page, size, sort: 'scheduleDate,desc' } }).then(r => r.data),
  publish: (date: string, marketType: MarketType = 'ENERGY') =>
    api.patch<Schedule>(`/schedules/${date}/publish`, null, { params: { marketType } }).then(r => r.data),
};

export const marketApi = {
  bidWindow: (date: string, marketType: MarketType = 'ENERGY') =>
    api.get<BidWindowStatus>(`/market/bid-window/${date}`, { params: { marketType } }).then(r => r.data),
};

export const bidApi = {
  submit: (data: { bidDate: string; marketType?: MarketType; slots: HourlyBid[] }) =>
    api.post<BidSubmission>('/bids', data).then(r => r.data),
  getOwn: (date: string, marketType: MarketType = 'ENERGY') =>
    api.get<BidSubmission>(`/bids/${date}`, { params: { marketType } }).then(r => r.data),
  getAll: (date: string, marketType: MarketType = 'ENERGY') =>
    api.get<BidSubmission[]>(`/bids/all/${date}`, { params: { marketType } }).then(r => r.data),
};

import type { HourlyBid } from '../types';

export const clearingApi = {
  run: (date: string, marketType: MarketType = 'ENERGY') =>
    api.post<ClearingResult>(`/clearing/${date}/run`, null, { params: { marketType } }).then(r => r.data),
  getResults: (date: string, marketType: MarketType = 'ENERGY') =>
    api.get<ClearingResult>(`/clearing/${date}/results`, { params: { marketType } }).then(r => r.data),
};

export const reportApi = {
  daily: (plantId: string, date: string, marketType: MarketType = 'ENERGY') =>
    api.get<DailyReport>(`/reports/daily/${plantId}/${date}`, { params: { marketType } }).then(r => r.data),
  monthly: (plantId: string, yearMonth: string, marketType: MarketType = 'ENERGY') =>
    api.get<MonthlyReport>(`/reports/monthly/${plantId}/${yearMonth}`, { params: { marketType } }).then(r => r.data),
  monthlyAll: (yearMonth: string, marketType: MarketType = 'ENERGY') =>
    api.get<MonthlyReport>(`/reports/monthly/all/${yearMonth}`, { params: { marketType } }).then(r => r.data),
  marketComparison: (yearMonth: string, marketType: MarketType = 'ENERGY') =>
    api.get<MarketCostComparison>(`/reports/market-comparison/${yearMonth}`, { params: { marketType } }).then(r => r.data),
  trends: (from: string, to: string, plantId?: string, marketType: MarketType = 'ENERGY') =>
    api.get<TrendDataPoint[]>(`/reports/trends/${from}/${to}`, { params: { plantId, marketType } }).then(r => r.data),
  bidParticipation: (plantId: string, from: string, to: string, marketType: MarketType = 'ENERGY') =>
    api.get<BidParticipationReport>(`/reports/bid-participation/${plantId}/${from}/${to}`, { params: { marketType } }).then(r => r.data),
};

export const aiApi = {
  insights: (message: string) =>
    api.post<AiInsight>('/ai/insights', { message }).then(r => r.data),
  bidStrategy: (plantId: string, bidDate?: string) =>
    api.post<AiInsight>(`/ai/bid-strategy/${plantId}`, null, { params: { bidDate } }).then(r => r.data),
  marketSummary: (date: string) =>
    api.get<AiInsight>(`/ai/market-summary/${date}`).then(r => r.data),
};

export default api;
