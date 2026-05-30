import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { bidApi } from '../services/api';
import type { BidSubmission } from '../types';

export default function ViewAllBidsPage() {
  const { date } = useParams<{ date: string }>();
  const [bids, setBids] = useState<BidSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!date) return;
    bidApi.getAll(date).then(setBids).catch(() => setBids([])).finally(() => setLoading(false));
  }, [date]);

  if (loading) return <p>Loading bids...</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">All Bids — {date}</h1>
      {bids.length === 0 ? (
        <p className="text-slate-500">No bids submitted yet.</p>
      ) : (
        bids.map((bid) => (
          <div key={bid.id} className="card">
            <h2 className="font-semibold">{bid.plantName} <span className="text-sm text-slate-500">({bid.status})</span></h2>
            <div className="overflow-x-auto mt-2">
              <table className="table text-xs">
                <thead>
                  <tr><th>Period</th><th>Bidding</th><th>Capacity</th><th>Rate</th><th>Reason</th></tr>
                </thead>
                <tbody>
                  {bid.hourlyBids.map((hb) => (
                    <tr key={hb.period}>
                      <td>{hb.period}</td>
                      <td>{hb.isBidding ? 'Yes' : 'No'}</td>
                      <td>{hb.bidCapacityMW ?? '-'}</td>
                      <td>{hb.bidRatePerKwh ?? '-'}</td>
                      <td>{hb.reasonCode ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
