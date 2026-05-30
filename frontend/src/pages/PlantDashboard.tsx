import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { marketApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { BidWindowStatus } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlarmClock, BarChart3, Calendar, FileText, Settings, TrendingUp } from 'lucide-react';

function formatCountdown(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{plantName}</h1>
        <p className="text-muted-foreground text-sm mt-1">{format(new Date(), 'EEEE, d MMMM yyyy')}</p>
      </div>

      {/* Bid window banner */}
      {isOpen ? (
        <Alert className="border-green-300 bg-green-50 text-green-900">
          <AlarmClock className="size-4 text-green-600" />
          <AlertTitle className="text-green-800 font-semibold">
            Schedule published — bid window is open
          </AlertTitle>
          <AlertDescription className="flex items-center justify-between gap-4 mt-2">
            <div>
              <span className="text-2xl font-mono font-bold text-green-700">{formatCountdown(countdown)}</span>
              <span className="text-sm ml-2 text-green-700">remaining</span>
            </div>
            <Button
              className="bg-green-700 hover:bg-green-800 text-white"
              onClick={() => navigate(`/plant/bid/${checkDate}`)}
            >
              Bid Now — {checkDate}
            </Button>
          </AlertDescription>
        </Alert>
      ) : isPublished ? (
        <Alert className="border-amber-300 bg-amber-50">
          <AlarmClock className="size-4 text-amber-600" />
          <AlertTitle className="text-amber-800 font-semibold">Bid window closed</AlertTitle>
          <AlertDescription className="text-amber-700">
            {windowStatus?.message ?? 'The bidding window for this schedule has closed.'}
          </AlertDescription>
        </Alert>
      ) : (
        <Alert>
          <Calendar className="size-4" />
          <AlertTitle>No schedule published yet</AlertTitle>
          <AlertDescription>
            {windowStatus?.message ?? 'Check back when the operator publishes a demand schedule.'}
          </AlertDescription>
        </Alert>
      )}

      {/* Date check */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Check a different date</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 items-end">
            <div className="flex-1 max-w-xs">
              <Label htmlFor="check-date" className="text-xs text-muted-foreground mb-1 block">Date</Label>
              <Input
                id="check-date"
                type="date"
                value={checkDate}
                onChange={(e) => setCheckDate(e.target.value)}
                className="h-8 text-sm"
              />
            </div>
            {windowStatus && (
              <Badge variant={isOpen ? 'default' : 'secondary'} className="mb-0.5">
                {isOpen ? 'Open' : isPublished ? 'Closed' : 'No schedule'}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="hover:border-primary/30 cursor-pointer transition-colors" onClick={() => navigate('/plant/reports/daily')}>
          <CardHeader className="pb-2">
            <FileText className="size-5 text-muted-foreground mb-1" />
            <CardTitle className="text-sm">Daily Report</CardTitle>
            <CardDescription className="text-xs">Per-period dispatch, revenue &amp; profit</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" variant="outline" className="w-full" onClick={(e) => { e.stopPropagation(); navigate('/plant/reports/daily'); }}>
              View Daily Report
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/30 cursor-pointer transition-colors" onClick={() => navigate('/plant/reports/monthly')}>
          <CardHeader className="pb-2">
            <BarChart3 className="size-5 text-muted-foreground mb-1" />
            <CardTitle className="text-sm">Monthly Report</CardTitle>
            <CardDescription className="text-xs">Monthly profit totals &amp; trends</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" variant="outline" className="w-full" onClick={(e) => { e.stopPropagation(); navigate('/plant/reports/monthly'); }}>
              View Monthly Report
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/30 cursor-pointer transition-colors" onClick={() => navigate('/plant/settings')}>
          <CardHeader className="pb-2">
            <Settings className="size-5 text-muted-foreground mb-1" />
            <CardTitle className="text-sm">Plant Settings</CardTitle>
            <CardDescription className="text-xs">Update energy cost &amp; bid reference rate</CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="sm" variant="outline" className="w-full" onClick={(e) => { e.stopPropagation(); navigate('/plant/settings'); }}>
              Edit Settings
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Latest results shortcut */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="size-4 text-muted-foreground" />
            <CardTitle className="text-sm">View clearing results</CardTitle>
          </div>
          <CardDescription className="text-xs">Jump to results for a specific date</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => navigate(`/plant/results/${today}`)}>
              Today — {today}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
