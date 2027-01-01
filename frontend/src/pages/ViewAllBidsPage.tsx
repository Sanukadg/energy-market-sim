import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Basket } from '@lucasmarkes/hairline/react';
import { bidApi, scheduleApi } from '../services/api';
import type { BidSubmission, Schedule } from '../types';
import { Badge } from '@/components/ui/badge';
import { Empty, Loading, PageHead, PanelHead } from '@/components/console';
import MarketDay from '@/components/MarketDay';
import { offeredMW, scheduleHours } from '@/lib/market';
import { fmt, label, NONE } from '@/lib/format';

export default function ViewAllBidsPage() {
  const { date } = useParams<{ date: string }>();
  const [bids, setBids] = useState<BidSubmission[]>([]);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!date) return;
    setLoading(true);
    Promise.all([
      bidApi.getAll(date).then(setBids).catch(() => setBids([])),
      scheduleApi.get(date).then(setSchedule).catch(() => setSchedule(null)),
    ]).finally(() => setLoading(false));
  }, [date]);


  if (loading) return <Loading label="Loading bids" />;

  const offered = offeredMW(bids);
  const slots = new Map(schedule?.hourlySlots.map((s) => [s.period, s]));
  const byPlant = bids.map((b) => new Map(b.hourlyBids.map((h) => [h.period, h])));
  const periods = Array.from(new Set([...slots.keys(), ...byPlant.flatMap((m) => [...m.keys()])])).sort((a, b) => a - b);

  return (
    <>
      <PageHead title={<>All Bids, <span className="m">{date}</span></>}>
        <p>{bids.length === 0 ? 'No bids submitted yet.' : `${bids.length} plant${bids.length > 1 ? 's' : ''} bidding`}</p>
      </PageHead>

      {schedule && (
        <section className="panel">
          <MarketDay hours={scheduleHours(schedule.hourlySlots).map((h) => ({ ...h, offered: bids.length ? offered.get(h.period) ?? 0 : undefined }))} />
        </section>
      )}

      {periods.length === 0 ? (
        <section className="panel">
          <Empty figure={<Basket label="An empty basket" />} title="Nothing for this day">
            <p>No schedule published for this date. No bids submitted yet.</p>
          </Empty>
        </section>
      ) : (
        <section className="panel">
          <PanelHead title="Published Bid Sheet" hint={schedule ? 'Each plant column gives MW offered at its rate in Rs/kWh, or the reason it is not bidding.' : 'No schedule published for this date.'}>
            {schedule && <Badge variant="secondary">{label(schedule.status)}</Badge>}
          </PanelHead>
          <div className="overflow-x-auto">
            <table className="ledger pin">
              <thead>
                <tr>
                  <th>Period</th><th className="n">Total Demand (MW)</th><th className="n">Committed Capacity (MW)</th><th className="n">Market Capacity (MW)</th>
                  {bids.map((b) => (
                    <th key={b.id} className="n"><span className="text-ink">{b.plantName}</span> ({label(b.status)})</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periods.map((p) => (
                  <tr key={p}>
                    <td className="m">{p}</td>
                    <td className="n">{fmt(slots.get(p)?.totalDemandMW)}</td>
                    <td className="n">{fmt(slots.get(p)?.committedCapacityMW)}</td>
                    <td className="n">{fmt(slots.get(p)?.marketCapacityMW)}</td>
                    {bids.map((b, i) => {
                      const h = byPlant[i].get(p);
                      return (
                        <td key={b.id} className={h?.isBidding ? 'n text-signal' : 'text-right text-dim'}>
                          {h?.isBidding ? `${h.bidCapacityMW ?? NONE} @ ${h.bidRatePerKwh ?? NONE}` : h?.reasonCode ? label(h.reasonCode) : 'Not bidding'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
