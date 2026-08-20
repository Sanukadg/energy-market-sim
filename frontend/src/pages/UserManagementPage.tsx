import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { userApi, authApi, plantApi } from '../services/api';
import type { UserAccount, Plant, FuelType } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

const FUEL_TYPES: FuelType[] = ['DIESEL', 'COAL', 'LNG', 'NAPTHA', 'FURNACE_OIL', 'BESS', 'HYDRO'];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function upcomingSuspendedDates(plant: Plant) {
  const t = today();
  return plant.suspendedDates.filter((d) => d >= t).sort();
}

function plantStatusLabel(plant: Plant): { text: string; variant: 'default' | 'secondary' | 'destructive' } {
  if (!plant.active) return { text: 'Disabled', variant: 'destructive' };
  const upcoming = upcomingSuspendedDates(plant);
  if (upcoming.length > 0) {
    return { text: `Suspended on ${upcoming.length} date${upcoming.length > 1 ? 's' : ''}`, variant: 'secondary' };
  }
  return { text: 'Active', variant: 'default' };
}

export default function UserManagementPage() {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [allPlants, setAllPlants] = useState<Plant[]>([]);
  const [datePicker, setDatePicker] = useState<Record<string, string>>({});
  const [stagedDates, setStagedDates] = useState<Record<string, string[]>>({});
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [tab, setTab] = useState<'register' | 'assign' | 'plants'>('register');

  const [assignForm, setAssignForm] = useState({ username: '', password: '', plantId: '' });
  const [registerForm, setRegisterForm] = useState({
    plantName: '', fuelType: 'DIESEL' as FuelType, totalCapacityMW: 300,
    committedCapacityMW: 0, generationCapacityCostPerDay: 0, avgEnergyCostPerKwh: 35, operatorUsername: '', operatorPassword: '',
  });

  const load = () => {
    userApi.list().then(setUsers);
    plantApi.list().then(setPlants);
    plantApi.listAll().then(setAllPlants);
  };

  useEffect(() => { load(); }, []);

  const handleDisable = async (id: string) => {
    setStatus(null);
    try {
      await plantApi.disable(id);
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatus({ ok: false, msg: msg || 'Failed to disable plant' });
    }
  };

  const handleEnable = async (id: string) => {
    setStatus(null);
    try {
      await plantApi.enable(id);
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatus({ ok: false, msg: msg || 'Failed to enable plant' });
    }
  };

  const handleAddStagedDate = (id: string) => {
    const d = datePicker[id];
    if (!d) return;
    setStagedDates({ ...stagedDates, [id]: Array.from(new Set([...(stagedDates[id] ?? []), d])).sort() });
    setDatePicker({ ...datePicker, [id]: '' });
  };

  const handleRemoveStagedDate = (id: string, date: string) => {
    setStagedDates({ ...stagedDates, [id]: (stagedDates[id] ?? []).filter((d) => d !== date) });
  };

  const handleSuspend = async (id: string) => {
    const dates = stagedDates[id] ?? [];
    if (dates.length === 0) {
      setStatus({ ok: false, msg: 'Add at least one date to suspend' });
      return;
    }
    setStatus(null);
    try {
      await plantApi.suspend(id, dates);
      setStagedDates({ ...stagedDates, [id]: [] });
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatus({ ok: false, msg: msg || 'Failed to suspend plant' });
    }
  };

  const handleUnsuspendDate = async (id: string, date: string) => {
    setStatus(null);
    try {
      await plantApi.unsuspend(id, [date]);
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatus({ ok: false, msg: msg || 'Failed to unsuspend plant' });
    }
  };

  const handleClearSuspensions = async (id: string) => {
    setStatus(null);
    try {
      await plantApi.unsuspend(id);
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatus({ ok: false, msg: msg || 'Failed to clear suspensions' });
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    try {
      await userApi.create({ username: assignForm.username, password: assignForm.password, role: 'PLANT_OPERATOR', plantId: assignForm.plantId });
      setStatus({ ok: true, msg: 'Operator account created' });
      setAssignForm({ username: '', password: '', plantId: '' });
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatus({ ok: false, msg: msg || 'Failed to create user' });
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    try {
      await authApi.registerPlant(registerForm);
      setStatus({ ok: true, msg: `Plant "${registerForm.plantName}" registered` });
      setRegisterForm({ plantName: '', fuelType: 'DIESEL', totalCapacityMW: 300, committedCapacityMW: 0, generationCapacityCostPerDay: 0, avgEnergyCostPerKwh: 35, operatorUsername: '', operatorPassword: '' });
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatus({ ok: false, msg: msg || 'Failed to register plant' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Plants &amp; Users</h1>
        <p className="text-muted-foreground text-sm mt-1">Register plants and manage operator accounts</p>
      </div>

      <div className="flex gap-2">
        <Button variant={tab === 'register' ? 'default' : 'outline'} size="sm" onClick={() => setTab('register')}>Register New Plant</Button>
        <Button variant={tab === 'assign' ? 'default' : 'outline'} size="sm" onClick={() => setTab('assign')}>Assign Operator</Button>
        <Button variant={tab === 'plants' ? 'default' : 'outline'} size="sm" onClick={() => setTab('plants')}>Manage Plants</Button>
      </div>

      {status && (
        <Alert className={status.ok ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}>
          {status.ok ? <CheckCircle2 className="size-4 text-green-600" /> : <AlertCircle className="size-4 text-red-600" />}
          <AlertDescription className={status.ok ? 'text-green-800' : 'text-red-800'}>{status.msg}</AlertDescription>
        </Alert>
      )}

      {tab === 'register' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Register New Plant</CardTitle>
            <CardDescription>Creates both the plant and an operator login</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Plant Name</Label>
                  <Input required value={registerForm.plantName} onChange={(e) => setRegisterForm({ ...registerForm, plantName: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Fuel Type</Label>
                  <Select value={registerForm.fuelType} onValueChange={(v) => setRegisterForm({ ...registerForm, fuelType: (v ?? 'DIESEL') as FuelType })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {FUEL_TYPES.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Total Capacity (MW)</Label>
                  <Input type="number" required value={registerForm.totalCapacityMW} onChange={(e) => setRegisterForm({ ...registerForm, totalCapacityMW: +e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Committed Capacity (MW)</Label>
                  <Input type="number" value={registerForm.committedCapacityMW} onChange={(e) => setRegisterForm({ ...registerForm, committedCapacityMW: +e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Generation Capacity Cost (Rs/Day)</Label>
                  <Input type="number" value={registerForm.generationCapacityCostPerDay} onChange={(e) => setRegisterForm({ ...registerForm, generationCapacityCostPerDay: +e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Avg Energy Cost (Rs/kWh)</Label>
                  <Input type="number" step="0.01" required value={registerForm.avgEnergyCostPerKwh} onChange={(e) => setRegisterForm({ ...registerForm, avgEnergyCostPerKwh: +e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Operator Username</Label>
                  <Input required value={registerForm.operatorUsername} onChange={(e) => setRegisterForm({ ...registerForm, operatorUsername: e.target.value })} />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Operator Password</Label>
                  <Input type="password" required value={registerForm.operatorPassword} onChange={(e) => setRegisterForm({ ...registerForm, operatorPassword: e.target.value })} />
                </div>
              </div>
              <Button type="submit">Register Plant &amp; Operator</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'assign' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Assign Operator to Existing Plant</CardTitle>
            <CardDescription>Create an additional operator login for a plant</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAssign} className="space-y-4 max-w-sm">
              <div className="space-y-1.5">
                <Label>Plant</Label>
                <Select value={assignForm.plantId} onValueChange={(v) => setAssignForm({ ...assignForm, plantId: v ?? '' })}>
                  <SelectTrigger><SelectValue placeholder="Select plant" /></SelectTrigger>
                  <SelectContent>
                    {plants.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Username</Label>
                <Input required value={assignForm.username} onChange={(e) => setAssignForm({ ...assignForm, username: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Password</Label>
                <Input type="password" required value={assignForm.password} onChange={(e) => setAssignForm({ ...assignForm, password: e.target.value })} />
              </div>
              <Button type="submit">Create Operator Login</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'plants' && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Manage Plants</CardTitle>
            <CardDescription>Disable a plant indefinitely, or suspend it on one or more specific dates. Disabled or suspended plants cannot submit bids for the affected date(s).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {allPlants.map((p) => {
              const s = plantStatusLabel(p);
              const suspended = upcomingSuspendedDates(p);
              const staged = stagedDates[p.id] ?? [];
              return (
                <div key={p.id} className="rounded-lg border p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Link to={`/nso/plants/${p.id}`} className="font-medium hover:underline">{p.name}</Link>
                      <Badge variant={s.variant} className="text-xs">{s.text}</Badge>
                    </div>
                    {p.active ? (
                      <Button type="button" size="sm" variant="destructive" onClick={() => handleDisable(p.id)}>
                        Disable
                      </Button>
                    ) : (
                      <Button type="button" size="sm" onClick={() => handleEnable(p.id)}>
                        Enable
                      </Button>
                    )}
                  </div>

                  {p.active && (
                    <div className="space-y-2">
                      {suspended.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {suspended.map((d) => (
                            <Badge key={d} variant="secondary" className="text-xs gap-1">
                              {d}
                              <button type="button" onClick={() => handleUnsuspendDate(p.id, d)} className="cursor-pointer">
                                <X className="size-3" />
                              </button>
                            </Badge>
                          ))}
                          <Button type="button" size="sm" variant="ghost" onClick={() => handleClearSuspensions(p.id)}>
                            Clear all
                          </Button>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5">
                        {staged.map((d) => (
                          <Badge key={d} variant="outline" className="text-xs gap-1">
                            {d}
                            <button type="button" onClick={() => handleRemoveStagedDate(p.id, d)} className="cursor-pointer">
                              <X className="size-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <Input
                          type="date"
                          className="h-7 w-40 text-xs"
                          value={datePicker[p.id] ?? ''}
                          onChange={(e) => setDatePicker({ ...datePicker, [p.id]: e.target.value })}
                        />
                        <Button type="button" size="sm" variant="outline" onClick={() => handleAddStagedDate(p.id)}>
                          Add Date
                        </Button>
                        <Button type="button" size="sm" disabled={staged.length === 0} onClick={() => handleSuspend(p.id)}>
                          Suspend {staged.length > 0 ? `(${staged.length})` : ''}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">All Users ({users.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Plant</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map(u => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.username}</TableCell>
                  <TableCell>
                    <Badge variant={u.role === 'NSO_ADMIN' ? 'default' : 'secondary'} className="text-xs">
                      {u.role === 'NSO_ADMIN' ? 'NSO Admin' : 'Plant Operator'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {u.plantId ? (
                      <Link to={`/nso/plants/${u.plantId}`} className="hover:text-foreground hover:underline">
                        {u.plantName}
                      </Link>
                    ) : '—'}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
