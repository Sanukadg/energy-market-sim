import { useState } from 'react';
import { format, addDays } from 'date-fns';
import { scheduleApi } from '../services/api';
import { useNavigate } from 'react-router-dom';

const DEFAULT_DEMAND = [1350,1450,1400,1700,1800,1900,1650,1300,1200,1100,1300,1200,1250,1500,1700,1900,2150,2100,2300,2600,2400,2100,1700,0];

export default function PublishSchedulePage() {
  const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd');
  const [scheduleDate, setScheduleDate] = useState(tomorrow);
  const [committedCapacity, setCommittedCapacity] = useState(900);
  const [hourlyDemand, setHourlyDemand] = useState<number[]>(DEFAULT_DEMAND);
  const [marketType, setMarketType] = useState<'ENERGY' | 'ANCILLARY'>('ENERGY');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const updateDemand = (index: number, value: number) => {
    const next = [...hourlyDemand];
    next[index] = value;
    setHourlyDemand(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      await scheduleApi.create({
        scheduleDate,
        committedCapacityMW: committedCapacity,
        hourlyDemand,
        marketType,
        publish: true,
      });
      setMessage('Schedule published successfully');
      navigate(`/nso/bids/${scheduleDate}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setMessage(msg || 'Failed to publish schedule');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Publish Demand Schedule</h1>
      <form onSubmit={handleSubmit} className="card space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm mb-1">Schedule Date</label>
            <input type="date" className="input" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm mb-1">Committed Capacity (MW)</label>
            <input type="number" className="input" value={committedCapacity} onChange={(e) => setCommittedCapacity(+e.target.value)} />
          </div>
          <div>
            <label className="block text-sm mb-1">Market Type</label>
            <select className="input" value={marketType} onChange={(e) => setMarketType(e.target.value as 'ENERGY' | 'ANCILLARY')}>
              <option value="ENERGY">Energy</option>
              <option value="ANCILLARY">Ancillary</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Period</th>
                {hourlyDemand.map((_, i) => (
                  <th key={i}>{i + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-semibold">Demand (MW)</td>
                {hourlyDemand.map((d, i) => (
                  <td key={i}>
                    <input type="number" className="input w-20 text-xs" value={d} onChange={(e) => updateDemand(i, +e.target.value)} />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {message && <p className={message.includes('success') ? 'text-green-600' : 'text-red-600'}>{message}</p>}
        <button type="submit" disabled={loading} className="btn btn-primary">
          {loading ? 'Publishing...' : 'Publish Schedule'}
        </button>
      </form>
    </div>
  );
}
