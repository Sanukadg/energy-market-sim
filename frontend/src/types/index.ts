export type UserRole = 'NSO_ADMIN' | 'PLANT_OPERATOR';
export type MarketType = 'ENERGY' | 'ANCILLARY';
export type FuelType = 'DIESEL' | 'COAL' | 'LNG' | 'NAPTHA' | 'FURNACE_OIL' | 'BESS' | 'HYDRO';

export interface SimulationPlantConfig {
  name: string;
  fuelType: FuelType;
  totalCapacityMW: number;
  committedCapacityMW: number;
  avgEnergyCostPerKwh: number;
  avgBidRatePerKwh?: number | null;
}

export interface SimulationDemandConfig {
  committedCapacityMW: number;
  hourlyDemand: number[];
}

export interface SimulationDefaults {
  committedCapacityMW: number;
  hourlyDemand: number[];
  plants: SimulationPlantConfig[];
}
export type BidReasonCode = 'EMERGENCY_REPAIR' | 'UNDER_OVERHAUL' | 'FUEL_SHORTAGE' | 'NOT_PERMITTED';

export interface AuthResponse {
  token: string;
  role: UserRole;
  plantId: string | null;
  plantName: string | null;
}

export interface Plant {
  id: string;
  name: string;
  fuelType: FuelType;
  totalCapacityMW: number;
  committedCapacityMW: number;
  nonCommittedCapacityMW: number;
  generationCapacityCostPerDay: number;
  avgEnergyCostPerKwh: number;
  avgBidRatePerKwh: number | null;
  active: boolean;
  suspendedDates: string[];
  minBidPercent: number | null;
  maxBidPercent: number | null;
  allowedBidHours: number[];
  createdAt: string;
}

export interface DemandSlot {
  period: number;
  totalDemandMW: number;
  committedCapacityMW: number;
  marketCapacityMW: number;
}

export interface Schedule {
  id: string;
  scheduleDate: string;
  status: string;
  marketType: MarketType;
  publishedAt: string | null;
  hourlySlots: DemandSlot[];
}

export interface HourlyBid {
  period: number;
  isBidding: boolean;
  reasonCode?: BidReasonCode;
  bidCapacityMW?: number;
  bidRatePerKwh?: number;
}

export interface BidSubmission {
  id: string;
  plantId: string;
  plantName: string;
  bidDate: string;
  status: string;
  marketType: MarketType;
  hourlyBids: HourlyBid[];
}

export interface ClearingAllocation {
  plantName: string;
  acceptedCapacityMW: number;
  acceptedRatePerKwh: number;
}

export interface ClearingPeriod {
  period: number;
  marketCapacityMW: number;
  marketClearingPrice: number;
  totalAllocatedMW: number;
  allocations: ClearingAllocation[];
  nonSelectedPlants: string[];
}

export interface ClearingResult {
  scheduleDate: string;
  marketType: MarketType;
  periods: ClearingPeriod[];
}

export interface BidParticipationRow {
  date: string;
  permittedHours: number;
  biddedHours: number;
  selectedHours: number;
}

export interface BidParticipationReport {
  plantName: string;
  from: string;
  to: string;
  permittedHoursPerDay: number;
  rows: BidParticipationRow[];
  totals: BidParticipationRow;
}

export interface DailyReportRow {
  period?: number;
  acceptedCapacityMW: number;
  acceptedRatePerKwh: number;
  marketClearingPrice: number;
  price1: number;
  price2: number;
  profit1: number;
  profit2: number;
}

export interface DailyReport {
  plantName: string;
  date: string;
  generationCapacityCostPerDay: number;
  rows: DailyReportRow[];
  totals: DailyReportRow;
}

export interface MonthlyReportRow {
  label: string;
  date?: string;
  acceptedMWh: number;
  dailyPrice1: number;
  dailyPrice2: number;
  dailyProfit1: number;
  dailyProfit2: number;
}

export interface MonthlyReport {
  plantName: string;
  month: string;
  rows: MonthlyReportRow[];
  totals: MonthlyReportRow;
}

export interface TrendDataPoint {
  date: string;
  period: number;
  marketClearingPrice: number;
  plantName?: string;
}

export interface AiInsight {
  content: string;
  stub: boolean;
}

export interface UserAccount {
  id: string;
  username: string;
  role: UserRole;
  plantId: string | null;
  plantName: string | null;
  createdAt: string;
}

export interface BidWindowStatus {
  scheduleDate: string;
  open: boolean;
  schedulePublished: boolean;
  publishedAt: string | null;
  closesAt: string | null;
  secondsRemaining: number;
  message: string;
}

export interface MarketCostComparison {
  month: string;
  totalMarketCost: number;
  totalCounterfactualCost: number;
  costDifference: number;
  savingsPercent: number;
  totalDispatchedMwh: number;
  avgMarketClearingPrice: number;
  avgWeightedEnergyCost: number;
  clearingDays: number;
  summary: string;
}

export type BidStrategyType = 'MARGINAL_COST' | 'MARKUP' | 'HISTORICAL' | 'STRATEGIC';

export interface SimulationRun {
  id: string;
  name: string;
  startDate: string;
  days: number;
  defaultStrategy: BidStrategyType;
  status: string;
  createdAt: string;
  completedAt: string | null;
  summary?: {
    avgMcpOverall: number;
    avgDailySystemCost: number;
    totalDispatchedMwh: number;
    topPerformerByProfit: string;
  };
  dailyMetrics?: {
    date: string;
    avgMcp: number;
    minMcp: number;
    maxMcp: number;
    peakPeriodMcp: number;
    totalDispatchedMwh: number;
    totalSystemCost: number;
  }[];
  plantMetrics?: {
    plantId: string;
    plantName: string;
    fuelType: string;
    strategyUsed: BidStrategyType;
    totalAcceptedMwh: number;
    totalProfit1: number;
    totalProfit2: number;
    dispatchHours: number;
    avgBidRate: number;
    marketSharePct: number;
  }[];
}

export interface PaginatedResponse<T> {
  content: T[];
  totalPages: number;
  number: number;
  totalElements: number;
}
