import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Basket } from '@lucasmarkes/hairline/react';
import api from '../services/api';
import type { BidStrategyType, FuelType, SimulationDefaults, SimulationPlantConfig, SimulationRun } from '../types';
import { Empty, Notice, PageHead, PanelHead, Reading } from '@/components/console';
import MarketDay, { HourInputs } from '@/components/MarketDay';
import { demandHours } from '@/lib/market';
import { AXIS, GRID, TOOLTIP } from '@/components/chart';
import { fmt, label, NONE } from '@/lib/format';

const STRATEGIES: { value: BidStrategyType; label: string; desc: string }[] = [
  { value: 'MARGINAL_COST', label: 'Marginal Cost', desc: 'Bid at energy cost, the competitive baseline' },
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

  const [name, setName] = useState('Baseline, All Marginal Cost');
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
    <>
      <PageHead title="Market Simulation Lab">
        <p>Configure the plant fleet and demand profile, then run multi-day competition simulations.</p>
      </PageHead>

      <div className="panel split split-4-8">
        <section>
          <PanelHead title="New Scenario" />
          <div className="seam grid gap-4 px-6 py-5">
            <div className="field">
              <label htmlFor="sim-name">Scenario name</label>
              <input id="sim-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div className="field">
                <label htmlFor="sim-start">Start date</label>
                <input id="sim-start" type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="sim-days">Days to simulate</label>
                <input id="sim-days" type="number" min={1} max={365} className="input" value={days} onChange={(e) => setDays(+e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="sim-strategy">Default bid strategy (all plants)</label>
              <select id="sim-strategy" className="input" aria-describedby="sim-strategy-hint" value={strategy} onChange={(e) => setStrategy(e.target.value as BidStrategyType)}>
                {STRATEGIES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              <p id="sim-strategy-hint" className="hint">{STRATEGIES.find((s) => s.value === strategy)?.desc}</p>
            </div>
            {error && <Notice ok={false}>{error}</Notice>}
            <button type="button" onClick={runSimulation} disabled={loading || plants.length === 0} className="btn btn-primary">
              {loading ? `Running ${days}-day simulation…` : 'Run Simulation'}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => loadDefaults(true)} className="btn btn-sm">Load defaults</button>
              <button type="button" onClick={restoreDefaults} className="btn btn-sm">Reset DB fleet</button>
            </div>
          </div>
        </section>

        <section>
          <PanelHead title="Past Runs" />
          <div className="seam overflow-x-auto">
            {runs.length === 0 ? (
              <Empty figure={<Basket label="An empty basket" />} title="No simulations yet">
                <p>Name a scenario and run it. Each run is kept here to compare.</p>
              </Empty>
            ) : (
              <table className="ledger pin">
                <thead>
                  <tr><th>Name</th><th className="n">Days</th><th>Strategy</th><th className="n">Avg MCP</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.id}>
                      <td className={`max-w-64 truncate font-medium ${run?.id === r.id ? 'text-signal' : ''}`} title={r.name}>{r.name}</td>
                      <td className="n">{r.days}</td>
                      <td>{label(r.defaultStrategy)}</td>
                      <td className="n">{r.summary?.avgMcpOverall?.toFixed(2) ?? NONE}</td>
                      <td>{label(r.status)}</td>
                      <td className="text-right">
                        <button type="button" aria-label={`View ${r.name}`} onClick={() => viewRun(r.id)} className="btn btn-sm btn-ghost">View</button>
                        <button type="button" aria-label={`Delete ${r.name}`} onClick={() => deleteRun(r.id)} className="btn btn-sm btn-ghost btn-danger">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {run && (
        <>
          <section className="panel">
            <PanelHead title={`${run.name}, summary`} />
            <dl className="readings">
              <Reading lead label="Avg MCP" unit="Rs/kWh">{run.summary?.avgMcpOverall?.toFixed(2)}</Reading>
              <Reading label="Avg Daily System Cost" unit="Rs">{fmt(run.summary?.avgDailySystemCost ?? 0)}</Reading>
              <Reading label="Total Dispatched" unit="MWh">{fmt(run.summary?.totalDispatchedMwh)}</Reading>
              <Reading label="Top Performer (Profit2)">{run.summary?.topPerformerByProfit}</Reading>
            </dl>
          </section>

          <div className="panel split split-7-5">
            {run.dailyMetrics && run.dailyMetrics.length > 0 && (
              <section>
                <PanelHead title="Daily Clearing Price (MCP)" hint="Rs/kWh" />
                <div className="h-80 px-4 pb-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={run.dailyMetrics} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid {...GRID} />
                      <XAxis dataKey="date" tickFormatter={(d) => format(new Date(d), 'MM/dd')} {...AXIS} />
                      <YAxis {...AXIS} />
                      <Tooltip {...TOOLTIP} />
                      <Legend wrapperStyle={{ fontSize: 14 }} formatter={(v) => <span style={{ color: 'var(--color-ink-2)' }}>{v}</span>} />
                      <Line type="monotone" dataKey="avgMcp" stroke="var(--color-cool)" strokeWidth={2} name="Avg MCP" dot={false} isAnimationActive={false} />
                      <Line type="monotone" dataKey="peakPeriodMcp" stroke="var(--color-ink)" strokeWidth={2} name="Peak MCP (17 to 21h)" dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
            {run.plantMetrics && run.plantMetrics.length > 0 && (
              <section>
                <PanelHead title="Profit by Plant (Profit2)" hint="Rs" />
                <div className="h-80 px-4 pb-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={run.plantMetrics} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid {...GRID} horizontal={false} vertical />
                      <XAxis type="number" tickFormatter={(v) => `${(Number(v) / 1e6).toFixed(0)}M`} {...AXIS} />
                      <YAxis type="category" dataKey="plantName" width={80} interval={0} {...AXIS} />
                      <Tooltip {...TOOLTIP} formatter={(v) => typeof v === 'number' ? v.toLocaleString() : String(v)} />
                      <Bar dataKey="totalProfit2" fill="var(--color-cool)" maxBarSize={18} radius={[0, 2, 2, 0]} name="Profit2 (Rs)" isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
          </div>

          {run.plantMetrics && run.plantMetrics.length > 0 && (
            <section className="panel">
              <PanelHead title="Plant Competition Results" />
              <div className="overflow-x-auto">
                <table className="ledger pin">
                  <thead>
                    <tr>
                      <th>Plant</th><th>Fuel</th><th>Strategy</th><th className="n">Accepted MWh</th><th className="n">Market Share</th>
                      <th className="n">Dispatch Hrs</th><th className="n">Profit1</th><th className="n">Profit2</th>
                    </tr>
                  </thead>
                  <tbody>
                    {run.plantMetrics.map((p) => (
                      <tr key={p.plantId}>
                        <td className="font-medium">{p.plantName}</td>
                        <td>{label(p.fuelType)}</td>
                        <td>{label(p.strategyUsed)}</td>
                        <td className="n">{p.totalAcceptedMwh?.toLocaleString()}</td>
                        <td className="n">{p.marketSharePct?.toFixed(1)}%</td>
                        <td className="n">{p.dispatchHours}</td>
                        <td className="n">{p.totalProfit1?.toLocaleString()}</td>
                        <td className="n">{p.totalProfit2?.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      <section className="panel">
        <h2>
          <button type="button" aria-expanded={showFleet} className="flex w-full cursor-pointer items-center gap-3 px-6 py-4 text-left hover:bg-paper-3 focus-visible:-outline-offset-2" onClick={() => setShowFleet(!showFleet)}>
            {showFleet ? <ChevronDown className="size-5 text-dim" aria-hidden /> : <ChevronRight className="size-5 text-dim" aria-hidden />}
            Plant Fleet ({plants.length} plants)
          </button>
        </h2>
        {showFleet && (
          <>
            <div className="overflow-x-auto">
              <table className="ledger pin">
                <thead>
                  <tr><th>Name</th><th>Fuel</th><th>Total MW</th><th>Committed MW</th><th>Energy cost</th><th>Avg bid rate</th><th><span className="sr-only">Remove</span></th></tr>
                </thead>
                <tbody>
                  {plants.map((p, i) => (
                    <tr key={i}>
                      <td><input aria-label={`Name, plant ${i + 1}`} className="input h-8 min-w-28" value={p.name} onChange={(e) => updatePlant(i, 'name', e.target.value)} /></td>
                      <td>
                        <select aria-label={`Fuel, ${p.name}`} className="input h-8 min-w-32" value={p.fuelType} onChange={(e) => updatePlant(i, 'fuelType', e.target.value)}>
                          {FUEL_TYPES.map((f) => <option key={f} value={f}>{label(f)}</option>)}
                        </select>
                      </td>
                      <td><input aria-label={`Total MW, ${p.name}`} type="number" className="input h-8 min-w-24" value={p.totalCapacityMW} onChange={(e) => updatePlant(i, 'totalCapacityMW', +e.target.value)} /></td>
                      <td><input aria-label={`Committed MW, ${p.name}`} type="number" className="input h-8 min-w-24" value={p.committedCapacityMW} onChange={(e) => updatePlant(i, 'committedCapacityMW', +e.target.value)} /></td>
                      <td><input aria-label={`Energy cost, ${p.name}`} type="number" step="0.01" className="input h-8 min-w-24" value={p.avgEnergyCostPerKwh} onChange={(e) => updatePlant(i, 'avgEnergyCostPerKwh', +e.target.value)} /></td>
                      <td><input aria-label={`Average bid rate, ${p.name}`} type="number" step="0.01" className="input h-8 min-w-24" value={p.avgBidRatePerKwh ?? ''} onChange={(e) => updatePlant(i, 'avgBidRatePerKwh', +e.target.value)} /></td>
                      <td className="text-right"><button type="button" aria-label={`Remove ${p.name}`} onClick={() => removePlant(i)} className="btn btn-sm btn-ghost btn-danger">Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4"><button type="button" onClick={addPlant} className="btn btn-sm">Add plant</button></div>
          </>
        )}
      </section>

      <section className="panel">
        <h2>
          <button type="button" aria-expanded={showDemand} className="flex w-full cursor-pointer items-center gap-3 px-6 py-4 text-left hover:bg-paper-3 focus-visible:-outline-offset-2" onClick={() => setShowDemand(!showDemand)}>
            {showDemand ? <ChevronDown className="size-5 text-dim" aria-hidden /> : <ChevronRight className="size-5 text-dim" aria-hidden />}
            Demand Profile (24-hour)
          </button>
        </h2>
        {showDemand && (
          <>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3 px-6 py-5">
              <div className="field w-56">
                <label htmlFor="sim-committed">Committed capacity (MW)</label>
                <input
                  id="sim-committed"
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
              <p className="hint pb-2">Market capacity per period = demand − committed capacity ({committedCapacity || 0} MW), never below 0</p>
            </div>
            <MarketDay hours={demandHours(hourlyDemand, committedCapacity)} />
            <div className="border-t-0!"><HourInputs idPrefix="sim-demand" values={hourlyDemand} onChange={updateDemand} /></div>
          </>
        )}
      </section>
    </>
  );
}
