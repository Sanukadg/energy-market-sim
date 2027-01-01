import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Plot } from '@lucasmarkes/hairline/react';
import { bidApi, clearingApi, scheduleApi } from '../services/api';
import type { BidSubmission, ClearingResult, Schedule } from '../types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, PageHead, PanelHead } from '@/components/console';
import MarketDay from '@/components/MarketDay';
import { offeredMW, scheduleHours } from '@/lib/market';
import { fmt, label } from '@/lib/format';

function StatusBadge({ status }: { status: string }) {
  return <Badge variant={status === 'PUBLISHED' ? 'secondary' : 'outline'}>{label(status)}</Badge>;
}

const ELSEWHERE = [
  { to: '/nso/users', title: 'Plants & Users', text: 'Register plants and operator accounts' },
  { to: '/nso/reports/daily', title: 'Daily Dispatch Report', text: 'Per-plant dispatch breakdown for any day' },
  { to: '/nso/reports/monthly', title: 'Monthly Analysis', text: 'System cost vs cost-plus baseline' },
  { to: '/simulation', title: 'Simulation Lab', text: 'Batch-run automated strategy experiments' },
];

export default function NsoDashboard() {
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [latest, setLatest] = useState<Schedule | null>(null);
  const [bids, setBids] = useState<BidSubmission[]>([]);
  const [clearing, setClearing] = useState<ClearingResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [lookupDate, setLookupDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    scheduleApi.list(page, 5).then((data) => {
      const content = data.content || [];
      setSchedules(content);
      setTotalPages(data.totalPages || 1);
      if (page === 0) setLatest(content.find((s) => s.status === 'PUBLISHED') ?? null);
    }).catch(() => setSchedules([])).finally(() => setLoading(false));
  }, [page]);

  useEffect(() => {
    if (!latest) return;
    bidApi.getAll(latest.scheduleDate).then(setBids).catch(() => setBids([]));
    clearingApi.getResults(latest.scheduleDate).then(setClearing).catch(() => setClearing(null));
  }, [latest]);

  const offered = offeredMW(bids);
  const cleared = new Map(clearing?.periods.map((p) => [p.period, p]));
  const hours = latest
    ? scheduleHours(latest.hourlySlots).map((h) => ({
        ...h,
        offered: bids.length ? offered.get(h.period) ?? 0 : undefined,
        cleared: clearing ? cleared.get(h.period)?.totalAllocatedMW ?? 0 : undefined,
        price: clearing ? cleared.get(h.period)?.marketClearingPrice ?? 0 : undefined,
      }))
    : [];

  return (
    <>
      <PageHead
        title="Market Operations"
        actions={<Button onClick={() => navigate('/nso/schedule/new')}>Publish New Schedule</Button>}
      >
        <p>Publish a demand schedule, wait for plant bids, then run clearing.</p>
      </PageHead>

      <section className="panel">
        {latest ? (
          <>
            <PanelHead
              title={<>Latest market day, <span className="m">{latest.scheduleDate}</span></>}
              hint={bids.length === 0 ? 'No bids submitted yet.' : `${bids.length} plant${bids.length > 1 ? 's' : ''} bidding${clearing ? ', cleared' : ', not cleared yet'}`}
            >
              <Button variant="outline" onClick={() => navigate(`/nso/bids/${latest.scheduleDate}`)}>View Bids</Button>
              <Button variant="outline" onClick={() => navigate(`/nso/clearing/${latest.scheduleDate}`)}>Run Clearing</Button>
            </PanelHead>
            <MarketDay hours={hours} />
          </>
        ) : loading ? (
          <div className="panel-body" role="status" aria-label="Loading"><div className="skeleton h-80" /></div>
        ) : (
          <Empty figure={<Plot label="An empty chart" />} title="No market day yet">
            <p>Publish a schedule first. It sets the 24-hour demand profile and opens the 30-minute bid window.</p>
          </Empty>
        )}
      </section>

      <section className="panel split split-8-4">
        <div>
          <PanelHead title="Recent Schedules" />
          {schedules.length === 0 ? (
            <p className="panel-body seam text-dim">{loading ? 'Loading…' : 'No schedules yet.'}</p>
          ) : (
            <>
              <div className="seam overflow-x-auto">
                <table className="ledger pin">
                  <thead>
                    <tr><th>Date</th><th>Status</th><th className="n">Peak demand (MW)</th><th><span className="sr-only">Open</span></th></tr>
                  </thead>
                  <tbody>
                    {schedules.map((s) => (
                      <tr key={s.id}>
                        <td className="m">{s.scheduleDate}</td>
                        <td><StatusBadge status={s.status} /></td>
                        <td className="n">{fmt(Math.max(0, ...s.hourlySlots.map((h) => h.totalDemandMW)))}</td>
                        <td className="text-right">
                          <Button size="sm" variant="ghost" aria-label={`Bids for ${s.scheduleDate}`} onClick={() => navigate(`/nso/bids/${s.scheduleDate}`)}>Bids</Button>
                          <Button size="sm" variant="ghost" aria-label={`Clearing for ${s.scheduleDate}`} onClick={() => navigate(`/nso/clearing/${s.scheduleDate}`)}>Clearing</Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="panel-head seam">
                <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>Previous</Button>
                <span className="text-sm text-dim">Page {page + 1} of {totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            </>
          )}
        </div>
        <div>
          <div className="flex items-end gap-2 px-6 py-4">
            <div className="field flex-1">
              <label htmlFor="lookup-date">View bids for a date</label>
              <input id="lookup-date" type="date" className="input" value={lookupDate} onChange={(e) => setLookupDate(e.target.value)} />
            </div>
            <Button variant="outline" onClick={() => navigate(`/nso/bids/${lookupDate}`)}>Go</Button>
          </div>
          <nav aria-label="Elsewhere" className="rows seam">
            {ELSEWHERE.map((l) => (
              <Link key={l.to} to={l.to}>
                <span className="font-medium">{l.title}</span>
                <span className="text-sm text-dim">{l.text}</span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <p className="text-sm text-dim">Today: {format(new Date(), 'EEEE, d MMMM yyyy')}</p>
    </>
  );
}
