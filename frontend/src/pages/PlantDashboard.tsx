import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Link, useNavigate } from 'react-router-dom';
import { Plug } from '@lucasmarkes/hairline/react';
import { marketApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { BidWindowStatus } from '../types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Empty, PageHead } from '@/components/console';
import { formatCountdown } from '@/lib/format';

const ELSEWHERE = [
  { to: '/plant/reports/daily', title: 'Daily Report', text: 'Per-period dispatch, revenue & profit' },
  { to: '/plant/reports/monthly', title: 'Monthly Report', text: 'Monthly profit totals & trends' },
  { to: '/plant/settings', title: 'Plant Settings', text: 'Update energy cost & bid reference rate' },
];

export default function PlantDashboard() {
  const { plantName } = useAuthStore();
  const navigate = useNavigate();
  const today = format(new Date(), 'yyyy-MM-dd');
  const [checkDate, setCheckDate] = useState(today);
  const [windowStatus, setWindowStatus] = useState<BidWindowStatus | null>(null);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    marketApi.bidWindow(checkDate).then(setWindowStatus).catch(() => setWindowStatus(null));
    const timer = setInterval(() => {
      marketApi.bidWindow(checkDate).then(setWindowStatus).catch(() => {});
    }, 5000);
    return () => clearInterval(timer);
  }, [checkDate]);

  useEffect(() => {
    if (!windowStatus?.open || windowStatus.secondsRemaining <= 0) {
      setCountdown(0);
      return;
    }
    setCountdown(windowStatus.secondsRemaining);
    const t = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [windowStatus]);

  const isOpen = windowStatus?.open ?? false;
  const isPublished = windowStatus?.schedulePublished ?? false;

  return (
    <>
      <PageHead title={plantName}><p>{format(new Date(), 'EEEE, d MMMM yyyy')}</p></PageHead>

      <section className="panel split split-8-4">
        <div className="grid content-center">
          {isOpen ? (
            <div className="grid grid-cols-[minmax(0,1fr)] justify-items-start gap-6 px-6 py-10">
              <h2>Schedule published, bid window is open</h2>
              <p>
                <span className="m text-6xl sm:text-7xl leading-none tracking-[-0.04em]">{formatCountdown(countdown)}</span>
                <span className="ml-3 text-dim">remaining</span>
              </p>
              <Button onClick={() => navigate(`/plant/bid/${checkDate}`)}>Bid Now for {checkDate}</Button>
            </div>
          ) : (
            <Empty figure={<Plug label="A plug lying by its socket" />} title={isPublished ? 'Bid window closed' : 'No schedule published yet'}>
              <p>
                {windowStatus?.message ?? (isPublished
                  ? 'The bidding window for this schedule has closed.'
                  : 'Check back when the operator publishes a demand schedule.')}
              </p>
            </Empty>
          )}
        </div>
        <div>
          <div className="flex items-end gap-3 px-6 py-5">
            <div className="field flex-1">
              <label htmlFor="check-date">Check a different date</label>
              <Input id="check-date" type="date" value={checkDate} onChange={(e) => setCheckDate(e.target.value)} />
            </div>
            {windowStatus && (
              <Badge variant={isOpen ? 'secondary' : 'outline'} className="mb-1.5">
                {isOpen ? 'Open' : isPublished ? 'Closed' : 'No schedule'}
              </Badge>
            )}
          </div>
          <nav aria-label="Elsewhere" className="rows seam">
            <Link to={`/plant/results/${today}`}>
              <span className="font-medium">View clearing results</span>
              <span className="text-sm text-dim">Today, {today}</span>
            </Link>
            {ELSEWHERE.map((l) => (
              <Link key={l.to} to={l.to}>
                <span className="font-medium">{l.title}</span>
                <span className="text-sm text-dim">{l.text}</span>
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </>
  );
}
