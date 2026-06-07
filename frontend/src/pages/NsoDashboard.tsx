import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { scheduleApi } from '../services/api';
import type { Schedule } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowRight, CheckCircle2, Circle, Clock, FileText, BarChart2, Users } from 'lucide-react';

function StatusBadge({ status }: { status: string }) {
  if (status === 'PUBLISHED') return <Badge className="bg-green-100 text-green-800 border-green-200">Published</Badge>;
  if (status === 'DRAFT') return <Badge variant="secondary">Draft</Badge>;
  return <Badge variant="outline">{status}</Badge>;
}

export default function NsoDashboard() {
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [lookupDate, setLookupDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    scheduleApi.list(page, 5).then((data) => {
      setSchedules(data.content || []);
      setTotalPages(data.totalPages || 1);
    }).catch(() => setSchedules([]));
  }, [page]);

  const latestPublished = schedules.find(s => s.status === 'PUBLISHED');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Market Operations</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Publish a demand schedule, wait for plant bids, then run clearing.
        </p>
      </div>

      {/* Workflow steps */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-primary/20 hover:border-primary/40 transition-colors cursor-pointer" onClick={() => navigate('/nso/schedule/new')}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">1</div>
              <ArrowRight className="size-4 text-muted-foreground" />
            </div>
            <CardTitle className="text-base mt-2">Publish Schedule</CardTitle>
            <CardDescription>Set 24-hour demand profile and open the 30-minute bid window</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" className="w-full" onClick={(e) => { e.stopPropagation(); navigate('/nso/schedule/new'); }}>
              Publish New Schedule
            </Button>
          </CardContent>
        </Card>

        <Card className={latestPublished ? 'border-amber-200 hover:border-amber-300 transition-colors' : ''}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div className={`size-8 rounded-full flex items-center justify-center text-sm font-bold ${latestPublished ? 'bg-amber-100 text-amber-800' : 'bg-muted text-muted-foreground'}`}>2</div>
              {latestPublished && <Clock className="size-4 text-amber-600" />}
            </div>
            <CardTitle className="text-base mt-2">View Bids</CardTitle>
            <CardDescription>Review plant bids for any published schedule</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {latestPublished && (
              <Button size="sm" variant="outline" className="w-full" onClick={() => navigate(`/nso/bids/${latestPublished.scheduleDate}`)}>
                Latest — {latestPublished.scheduleDate}
              </Button>
            )}
            <div className="flex gap-1.5 items-end">
              <div className="flex-1">
                <Label className="text-xs text-muted-foreground mb-1 block">Or pick a date</Label>
                <Input
                  type="date"
                  className="h-8 text-sm"
                  value={lookupDate}
                  onChange={(e) => setLookupDate(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
              <Button size="sm" variant="outline" className="h-8" onClick={() => navigate(`/nso/bids/${lookupDate}`)}>
                Go
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className={latestPublished ? 'border-blue-200 hover:border-blue-300 transition-colors' : ''}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div className={`size-8 rounded-full flex items-center justify-center text-sm font-bold ${latestPublished ? 'bg-blue-100 text-blue-800' : 'bg-muted text-muted-foreground'}`}>3</div>
              {latestPublished && <CheckCircle2 className="size-4 text-blue-600" />}
            </div>
            <CardTitle className="text-base mt-2">Run Clearing</CardTitle>
            <CardDescription>Execute merit-order dispatch and generate plant reports</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {latestPublished && (
              <Button size="sm" variant="outline" className="w-full" onClick={() => navigate(`/nso/clearing/${latestPublished.scheduleDate}`)}>
                Latest — {latestPublished.scheduleDate}
              </Button>
            )}
            {!latestPublished && (
              <p className="text-xs text-muted-foreground">Publish a schedule first</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent schedules */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Recent Schedules</CardTitle>
          <CardDescription className="text-xs">Click Bids or Clearing to jump to that day</CardDescription>
        </CardHeader>
        <CardContent>
          {schedules.length === 0 ? (
            <p className="text-sm text-muted-foreground">No schedules yet.</p>
          ) : (
            <>
              <ul className="divide-y divide-border">
                {schedules.map(s => (
                  <li key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div className="flex items-center gap-3">
                      <span className="font-medium tabular-nums">{s.scheduleDate}</span>
                      <StatusBadge status={s.status} />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2.5 text-xs"
                        onClick={() => navigate(`/nso/bids/${s.scheduleDate}`)}
                      >
                        Bids
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2.5 text-xs"
                        onClick={() => navigate(`/nso/clearing/${s.scheduleDate}`)}
                      >
                        Clearing
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between mt-4">
                <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>Previous</Button>
                <span className="text-xs text-muted-foreground">Page {page + 1} of {totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Secondary actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="hover:border-slate-300 cursor-pointer transition-colors" onClick={() => navigate('/nso/users')}>
          <CardHeader className="py-4">
            <div className="flex items-center gap-3">
              <Users className="size-5 text-muted-foreground" />
              <div>
                <CardTitle className="text-sm">Plants &amp; Users</CardTitle>
                <CardDescription className="text-xs">Register plants and operator accounts</CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>
        <Card className="hover:border-slate-300 cursor-pointer transition-colors" onClick={() => navigate('/nso/reports/daily')}>
          <CardHeader className="py-4">
            <div className="flex items-center gap-3">
              <BarChart2 className="size-5 text-muted-foreground" />
              <div>
                <CardTitle className="text-sm">Daily Dispatch Report</CardTitle>
                <CardDescription className="text-xs">Per-plant dispatch breakdown for any day</CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>
        <Card className="hover:border-slate-300 cursor-pointer transition-colors" onClick={() => navigate('/nso/reports/monthly')}>
          <CardHeader className="py-4">
            <div className="flex items-center gap-3">
              <FileText className="size-5 text-muted-foreground" />
              <div>
                <CardTitle className="text-sm">Monthly Analysis</CardTitle>
                <CardDescription className="text-xs">System cost vs cost-plus baseline</CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>
        <Card className="hover:border-slate-300 cursor-pointer transition-colors" onClick={() => navigate('/simulation')}>
          <CardHeader className="py-4">
            <div className="flex items-center gap-3">
              <Circle className="size-5 text-muted-foreground" />
              <div>
                <CardTitle className="text-sm">Simulation Lab</CardTitle>
                <CardDescription className="text-xs">Batch-run automated strategy experiments</CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        Today: {format(new Date(), 'EEEE, d MMMM yyyy')}
      </p>
    </div>
  );
}
