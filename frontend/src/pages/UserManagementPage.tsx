import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { userApi, authApi, plantApi } from '../services/api';
import type { UserAccount, Plant, FuelType } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Notice, PageHead, PanelHead } from '@/components/console';
import { label, NONE } from '@/lib/format';
import { X } from 'lucide-react';

const FUEL_TYPES: FuelType[] = ['DIESEL', 'COAL', 'LNG', 'NAPTHA', 'FURNACE_OIL', 'BESS', 'HYDRO'];

const TABS = [
  { id: 'register', label: 'Register New Plant' },
  { id: 'assign', label: 'Assign Operator' },
  { id: 'plants', label: 'Manage Plants' },
] as const;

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
    <>
      <PageHead title={<>Plants &amp; Users</>}><p>Register plants and manage operator accounts</p></PageHead>

      {status && <Notice ok={status.ok}>{status.msg}</Notice>}

      <section className="panel">
        <div role="tablist" aria-label="Plants and operators" className="tabs">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls="tab-panel" className="tab" onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
          {tab === 'register' && (
            <>
              <PanelHead title="Register New Plant" hint="Creates both the plant and an operator login" />
              <form onSubmit={handleRegister} className="grid gap-5 px-6 pb-6">
                <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="field">
                    <label htmlFor="reg-name">Plant Name</label>
                    <Input id="reg-name" required value={registerForm.plantName} onChange={(e) => setRegisterForm({ ...registerForm, plantName: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="reg-fuel">Fuel Type</label>
                    <Select value={registerForm.fuelType} onValueChange={(v) => setRegisterForm({ ...registerForm, fuelType: (v ?? 'DIESEL') as FuelType })}>
                      <SelectTrigger id="reg-fuel"><SelectValue>{(v: string) => label(v)}</SelectValue></SelectTrigger>
                      <SelectContent>
                        {FUEL_TYPES.map(f => <SelectItem key={f} value={f}>{label(f)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="field">
                    <label htmlFor="reg-total">Total Capacity (MW)</label>
                    <Input id="reg-total" type="number" required value={registerForm.totalCapacityMW} onChange={(e) => setRegisterForm({ ...registerForm, totalCapacityMW: +e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="reg-committed">Committed Capacity (MW)</label>
                    <Input id="reg-committed" type="number" value={registerForm.committedCapacityMW} onChange={(e) => setRegisterForm({ ...registerForm, committedCapacityMW: +e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="reg-gencost">Generation Capacity Cost (Rs/Day)</label>
                    <Input id="reg-gencost" type="number" value={registerForm.generationCapacityCostPerDay} onChange={(e) => setRegisterForm({ ...registerForm, generationCapacityCostPerDay: +e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="reg-cost">Avg Energy Cost (Rs/kWh)</label>
                    <Input id="reg-cost" type="number" step="0.01" required value={registerForm.avgEnergyCostPerKwh} onChange={(e) => setRegisterForm({ ...registerForm, avgEnergyCostPerKwh: +e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="reg-user">Operator Username</label>
                    <Input id="reg-user" autoComplete="off" required value={registerForm.operatorUsername} onChange={(e) => setRegisterForm({ ...registerForm, operatorUsername: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="reg-pass">Operator Password</label>
                    <Input id="reg-pass" type="password" autoComplete="new-password" required value={registerForm.operatorPassword} onChange={(e) => setRegisterForm({ ...registerForm, operatorPassword: e.target.value })} />
                  </div>
                </div>
                <Button type="submit" className="justify-self-start">Register Plant &amp; Operator</Button>
              </form>
            </>
          )}

          {tab === 'assign' && (
            <>
              <PanelHead title="Assign Operator to Existing Plant" hint="Create an additional operator login for a plant" />
              <form onSubmit={handleAssign} className="grid gap-5 px-6 pb-6">
                <div className="grid gap-x-4 gap-y-5 sm:grid-cols-3">
                  <div className="field">
                    <label htmlFor="asg-plant">Plant</label>
                    <Select value={assignForm.plantId} onValueChange={(v) => setAssignForm({ ...assignForm, plantId: v ?? '' })}>
                      <SelectTrigger id="asg-plant"><SelectValue>{(v: string) => plants.find((p) => p.id === v)?.name ?? 'Select plant'}</SelectValue></SelectTrigger>
                      <SelectContent>
                        {plants.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="field">
                    <label htmlFor="asg-user">Username</label>
                    <Input id="asg-user" autoComplete="off" required value={assignForm.username} onChange={(e) => setAssignForm({ ...assignForm, username: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="asg-pass">Password</label>
                    <Input id="asg-pass" type="password" autoComplete="new-password" required value={assignForm.password} onChange={(e) => setAssignForm({ ...assignForm, password: e.target.value })} />
                  </div>
                </div>
                <Button type="submit" className="justify-self-start">Create Operator Login</Button>
              </form>
            </>
          )}

          {tab === 'plants' && (
            <>
              <PanelHead
                title="Manage Plants"
                hint="Disable a plant indefinitely, or suspend it on one or more specific dates. Disabled or suspended plants cannot submit bids for the affected date(s)."
              />
              <ul className="seam">
                {allPlants.map((p) => {
                  const s = plantStatusLabel(p);
                  const suspended = upcomingSuspendedDates(p);
                  const staged = stagedDates[p.id] ?? [];
                  return (
                    <li key={p.id} className="grid items-center gap-x-6 gap-y-3 border-b px-6 py-3 last:border-b-0 lg:grid-cols-[220px_minmax(0,1fr)_auto_96px]">
                      <div className="flex flex-wrap items-center gap-3">
                        <Link to={`/nso/plants/${p.id}`} className="link font-medium">{p.name}</Link>
                        <Badge variant={s.variant}>{s.text}</Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {p.active && suspended.map((d) => (
                          <Badge key={d} variant="secondary">
                            <span className="m">{d}</span>
                            <button type="button" aria-label={`Lift suspension on ${d} for ${p.name}`} onClick={() => handleUnsuspendDate(p.id, d)} className="chip-x"><X className="size-3.5" aria-hidden /></button>
                          </Badge>
                        ))}
                        {p.active && suspended.length > 0 && (
                          <Button type="button" size="sm" variant="ghost" onClick={() => handleClearSuspensions(p.id)}>Clear all</Button>
                        )}
                        {p.active && staged.map((d) => (
                          <Badge key={d} variant="outline">
                            <span className="m">{d}</span>
                            <button type="button" aria-label={`Remove ${d} from the dates to suspend`} onClick={() => handleRemoveStagedDate(p.id, d)} className="chip-x"><X className="size-3.5" aria-hidden /></button>
                          </Badge>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {p.active && (
                          <>
                            <Input type="date" aria-label={`Date to suspend ${p.name}`} className="h-8 w-40" value={datePicker[p.id] ?? ''} onChange={(e) => setDatePicker({ ...datePicker, [p.id]: e.target.value })} />
                            <Button type="button" size="sm" variant="outline" onClick={() => handleAddStagedDate(p.id)}>Add Date</Button>
                            <Button type="button" size="sm" variant="outline" disabled={staged.length === 0} onClick={() => handleSuspend(p.id)}>
                              Suspend {staged.length > 0 ? `(${staged.length})` : ''}
                            </Button>
                          </>
                        )}
                      </div>
                      {p.active ? (
                        <Button type="button" size="sm" variant="destructive" className="justify-self-start lg:justify-self-end" onClick={() => handleDisable(p.id)}>Disable</Button>
                      ) : (
                        <Button type="button" size="sm" variant="outline" className="justify-self-start lg:justify-self-end" onClick={() => handleEnable(p.id)}>Enable</Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </section>

      <section className="panel">
        <PanelHead title={`All Users (${users.length})`} />
        <div className="overflow-x-auto">
          <table className="ledger pin">
            <thead><tr><th>Username</th><th>Role</th><th>Plant</th><th className="n">Created</th></tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td className="font-medium">{u.username}</td>
                  <td>{u.role === 'NSO_ADMIN' ? 'NSO Admin' : 'Plant Operator'}</td>
                  <td>{u.plantId ? <Link to={`/nso/plants/${u.plantId}`} className="link">{u.plantName}</Link> : NONE}</td>
                  <td className="n">{new Date(u.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
