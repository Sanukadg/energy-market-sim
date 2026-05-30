import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import api from '../services/api';
import type { BidStrategyType, FuelType, SimulationDefaults, SimulationPlantConfig, SimulationRun } from '../types';

const STRATEGIES: { value: BidStrategyType; label: string; desc: string }[] = [
  { value: 'MARGINAL_COST', label: 'Marginal Cost', desc: 'Bid at energy cost — competitive baseline' },
  { value: 'MARKUP', label: 'Cost + 15% Markup', desc: 'Coal/LNG typical behaviour' },
  { value: 'HISTORICAL', label: 'Historical Rate', desc: 'Use rolling average bid rate' },
  { value: 'STRATEGIC', label: 'Strategic (10% shade)', desc: 'Bid below historical to win dispatch' },
];

const FUEL_TYPES: FuelType[] = ['COAL', 'LNG', 'HYDRO', 'DIESEL', 'NAPTHA', 'FURNACE_OIL', 'BESS'];

const emptyPlant = (): SimulationPlantConfig => ({
  name: 'New Plant',
  fuelType: 'COAL',
  totalCapacityMW: 100,
  committedCapacityMW: 0,
  avgEnergyCostPerKwh: 30,
  avgBidRatePerKwh: 35,
});

export default function SimulationDashboardPage() {
  const [runs, setRuns] = useState<SimulationRun[]>([]);
  const [selected, setSelected] = useState<SimulationRun | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('Baseline — All Marginal Cost');
  const [days, setDays] = useState(30);
  const [startDate, setStartDate] = useState('2026-01-01');
  const [strategy, setStrategy] = useState<BidStrategyType>('MARGINAL_COST');

  const [plants, setPlants] = useState<SimulationPlantConfig[]>([]);
  const [committedCapacity, setCommittedCapacity] = useState('900');
  const [hourlyDemand, setHourlyDemand] = useState<string[]>(Array(24).fill('0'));
  const [showFleet, setShowFleet] = useState(false);
  const [showDemand, setShowDemand] = useState(false);
  const demandDirtyRef = useRef(false);

  const loadDefaults = async (forceDemand = false) => {
    const res = await api.get<SimulationDefaults>('/simulation/defaults');
    setPlants(res.data.plants);
    if (forceDemand || !demandDirtyRef.current) {
      setCommittedCapacity(String(res.data.committedCapacityMW));
      setHourlyDemand(res.data.hourlyDemand.map(String));
    }
    if (forceDemand) {
      demandDirtyRef.current = false;
    }
  };

  const loadRuns = () => {
    api.get<SimulationRun[]>('/simulation').then((r) => setRuns(r.data)).catch(() => setRuns([]));
  };

  useEffect(() => {
    loadDefaults();
    loadRuns();
  }, []);

  const updatePlant = (index: number, field: keyof SimulationPlantConfig, value: string | number) => {
    setPlants((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  };

  const addPlant = () => setPlants((prev) => [...prev, emptyPlant()]);
  const removePlant = (index: number) => setPlants((prev) => prev.filter((_, i) => i !== index));

  const updateDemand = (index: number, value: string) => {
    demandDirtyRef.current = true;
    setHourlyDemand((prev) => prev.map((d, i) => (i === index ? value : d)));
  };

  const parseDemand = (): { committedCapacityMW: number; hourlyDemand: number[] } => {
    const committed = parseFloat(committedCapacity);
    if (Number.isNaN(committed) || committed < 0) {
      throw new Error('Committed capacity must be a valid number');
    }
    const hourly = hourlyDemand.map((v, i) => {
      const n = parseFloat(v);
      if (Number.isNaN(n) || n < 0) {
        throw new Error(`Invalid demand for period ${i + 1}`);
      }
      return n;
    });
    if (hourly.length !== 24) {
      throw new Error('Demand profile must have 24 hourly values');
    }
    return { committedCapacityMW: committed, hourlyDemand: hourly };
  };

  const runSimulation = async () => {
    setLoading(true);
    setError('');
    try {
      const demand = parseDemand();
      const result = await api.post<SimulationRun>('/simulation/run', {
        name,
        startDate,
        days,
        defaultStrategy: strategy,
        plants,
        demand,
      });
      setSelected(result.data);
      loadRuns();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        ?? (err instanceof Error ? err.message : null);
      setError(msg || 'Simulation failed');
    } finally {
      setLoading(false);
    }
  };

  const viewRun = async (id: string) => {
    const res = await api.get<SimulationRun>(`/simulation/${id}`);
    setSelected(res.data);
  };

  const deleteRun = async (id: string) => {
    if (!confirm('Delete this simulation run?')) return;
    await api.delete(`/simulation/${id}`);
    if (selected?.id === id) setSelected(null);
    loadRuns();
  };

  const restoreDefaults = async () => {
    await api.post('/simulation/defaults/restore');
    await loadDefaults();
  };

  const run = selected;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Market Simulation Lab</h1>
        <p className="text-slate-600 mt-1">
          Configure the plant fleet and demand profile, then run multi-day competition simulations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-1 space-y-4">
          <h2 className="font-semibold text-lg">New Scenario</h2>
          <div>
            <label className="block text-sm mb-1">Scenario name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm mb-1">Start date</label>
            <input type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm mb-1">Days to simulate</label>
            <input type="number" min={1} max={365} className="input" value={days} onChange={(e) => setDays(+e.target.value)} />
          </div>
          <div>
            <label className="block text-sm mb-1">Default bid strategy (all plants)</label>
            <select className="input" value={strategy} onChange={(e) => setStrategy(e.target.value as BidStrategyType)}>
              {STRATEGIES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={() => loadDefaults(true)} className="btn btn-secondary text-xs flex-1">
              Load defaults
            </button>
            <button type="button" onClick={restoreDefaults} className="btn btn-secondary text-xs flex-1">
              Reset DB fleet
            </button>
          </div>

          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button onClick={runSimulation} disabled={loading || plants.length === 0} className="btn btn-primary w-full">
            {loading ? `Running ${days}-day simulation…` : 'Run Simulation'}
          </button>
        </div>

        <div className="card lg:col-span-2">
          <h2 className="font-semibold text-lg mb-3">Past Runs</h2>
          {runs.length === 0 ? (
            <p className="text-slate-500 text-sm">No simulations yet.</p>
          ) : (
            <table className="table text-sm">
              <thead>
                <tr><th>Name</th><th>Days</th><th>Strategy</th><th>Avg MCP</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>{r.days}</td>
                    <td>{r.defaultStrategy}</td>
                    <td>{r.summary?.avgMcpOverall?.toFixed(2) ?? '-'}</td>
                    <td>{r.status}</td>
                    <td className="space-x-2 whitespace-nowrap">
                      <button onClick={() => viewRun(r.id)} className="text-blue-600 text-xs hover:underline">View</button>
                      <button onClick={() => deleteRun(r.id)} className="text-red-600 text-xs hover:underline">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Plant fleet editor */}
      <div className="card">
        <div
          role="button"
          tabIndex={0}
          className="w-full text-left flex justify-between items-center cursor-pointer"
          onClick={() => setShowFleet(!showFleet)}
          onKeyDown={(e) => e.key === 'Enter' && setShowFleet(!showFleet)}
        >
          <h2 className="font-semibold text-lg">Plant Fleet ({plants.length} plants)</h2>
          <span className="text-slate-400">{showFleet ? '▲' : '▼'}</span>
        </div>
        {showFleet && (
          <div className="mt-4 overflow-x-auto" onClick={(e) => e.stopPropagation()}>
            <table className="table text-xs">
              <thead>
                <tr>
                  <th>Name</th><th>Fuel</th><th>Total MW</th><th>Committed MW</th>
                  <th>Energy cost</th><th>Avg bid rate</th><th></th>
                </tr>
              </thead>
              <tbody>
                {plants.map((p, i) => (
                  <tr key={i}>
                    <td><input className="input-cell" value={p.name} onChange={(e) => updatePlant(i, 'name', e.target.value)} /></td>
                    <td>
                      <select className="input-cell" value={p.fuelType} onChange={(e) => updatePlant(i, 'fuelType', e.target.value)}>
                        {FUEL_TYPES.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </td>
                    <td><input type="number" className="input-cell" value={p.totalCapacityMW} onChange={(e) => updatePlant(i, 'totalCapacityMW', +e.target.value)} /></td>
                    <td><input type="number" className="input-cell" value={p.committedCapacityMW} onChange={(e) => updatePlant(i, 'committedCapacityMW', +e.target.value)} /></td>
                    <td><input type="number" step="0.01" className="input-cell" value={p.avgEnergyCostPerKwh} onChange={(e) => updatePlant(i, 'avgEnergyCostPerKwh', +e.target.value)} /></td>
                    <td><input type="number" step="0.01" className="input-cell" value={p.avgBidRatePerKwh ?? ''} onChange={(e) => updatePlant(i, 'avgBidRatePerKwh', +e.target.value)} /></td>
                    <td><button type="button" onClick={() => removePlant(i)} className="text-red-500 text-xs">Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" onClick={addPlant} className="btn btn-secondary text-xs mt-3">+ Add plant</button>
          </div>
        )}
      </div>

      {/* Demand profile editor */}
      <div className="card">
        <button
          type="button"
          className="w-full text-left flex justify-between items-center cursor-pointer"
          onClick={() => setShowDemand(!showDemand)}
        >
          <h2 className="font-semibold text-lg">Demand Profile (24-hour)</h2>
          <span className="text-slate-400">{showDemand ? '▲' : '▼'}</span>
        </button>
        {showDemand && (
          <div
            className="mt-4 space-y-4"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-48">
              <label className="block text-sm mb-1">Committed capacity (MW)</label>
              <input
                type="text"
                inputMode="decimal"
                className="input"
                value={committedCapacity}
                onChange={(e) => {
                  demandDirtyRef.current = true;
                  setCommittedCapacity(e.target.value);
                }}
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {hourlyDemand.map((d, i) => (
                <div key={i}>
                  <label className="block text-xs text-slate-500 mb-1">Period {i + 1}</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    className="input"
                    value={d}
                    onChange={(e) => updateDemand(i, e.target.value)}
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              Market capacity per period = demand − committed capacity ({committedCapacity || 0} MW)
            </p>
          </div>
        )}
      </div>

      {run && (
        <div className="space-y-6">
          <div className="card">
            <h2 className="font-semibold text-lg">{run.name} — Summary</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              <div><p className="text-xs text-slate-500">Avg MCP (Rs/kWh)</p><p className="text-xl font-bold">{run.summary?.avgMcpOverall?.toFixed(2)}</p></div>
              <div><p className="text-xs text-slate-500">Avg Daily System Cost (Rs)</p><p className="text-xl font-bold">{(run.summary?.avgDailySystemCost ?? 0).toLocaleString()}</p></div>
              <div><p className="text-xs text-slate-500">Total Dispatched (MWh)</p><p className="text-xl font-bold">{run.summary?.totalDispatchedMwh?.toLocaleString()}</p></div>
              <div><p className="text-xs text-slate-500">Top Performer (Profit2)</p><p className="text-xl font-bold">{run.summary?.topPerformerByProfit}</p></div>
            </div>
          </div>

          {run.dailyMetrics && run.dailyMetrics.length > 0 && (
            <div className="card h-72">
              <h3 className="font-semibold mb-2">Daily Clearing Price (MCP)</h3>
              <ResponsiveContainer width="100%" height="90%">
                <LineChart data={run.dailyMetrics}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(d) => format(new Date(d), 'MM/dd')} tick={{ fontSize: 10 }} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="avgMcp" stroke="#2563eb" name="Avg MCP" dot={false} />
                  <Line type="monotone" dataKey="peakPeriodMcp" stroke="#dc2626" name="Peak MCP (17–21h)" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {run.plantMetrics && run.plantMetrics.length > 0 && (
            <>
              <div className="card h-72">
                <h3 className="font-semibold mb-2">Profit by Plant (Profit2)</h3>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={run.plantMetrics} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" tickFormatter={(v) => `${(Number(v) / 1e6).toFixed(0)}M`} />
                    <YAxis type="category" dataKey="plantName" width={70} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v) => typeof v === 'number' ? v.toLocaleString() : String(v)} />
                    <Bar dataKey="totalProfit2" fill="#16a34a" name="Profit2 (Rs)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="card overflow-x-auto">
                <h3 className="font-semibold mb-3">Plant Competition Results</h3>
                <table className="table text-sm">
                  <thead>
                    <tr>
                      <th>Plant</th><th>Fuel</th><th>Strategy</th>
                      <th>Accepted MWh</th><th>Market Share</th>
                      <th>Dispatch Hrs</th><th>Profit1</th><th>Profit2</th>
                    </tr>
                  </thead>
                  <tbody>
                    {run.plantMetrics.map((p) => (
                      <tr key={p.plantId}>
                        <td>{p.plantName}</td>
                        <td>{p.fuelType}</td>
                        <td>{p.strategyUsed}</td>
                        <td>{p.totalAcceptedMwh?.toLocaleString()}</td>
                        <td>{p.marketSharePct?.toFixed(1)}%</td>
                        <td>{p.dispatchHours}</td>
                        <td>{p.totalProfit1?.toLocaleString()}</td>
                        <td>{p.totalProfit2?.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
