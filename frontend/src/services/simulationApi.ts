import type { BidStrategyType, SimulationRun } from '../types';

export const simulationApi = {
  run: (data: {
    name: string;
    startDate: string;
    days: number;
    defaultStrategy: BidStrategyType;
  }) => import('./api').then(m => m.default.post<SimulationRun>('/simulation/run', data).then(r => r.data)),

  list: () => import('./api').then(m => m.default.get<SimulationRun[]>('/simulation').then(r => r.data)),

  get: (id: string) => import('./api').then(m => m.default.get<SimulationRun>(`/simulation/${id}`).then(r => r.data)),
};
