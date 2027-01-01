import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Terrain } from '@lucasmarkes/hairline/react';
import { useAuthStore } from '../stores/authStore';
import { Notice } from '@/components/console';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      const role = localStorage.getItem('role');
      navigate(role === 'NSO_ADMIN' ? '/nso/dashboard' : '/plant/dashboard');
    } catch {
      setError('Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="shell grid min-h-dvh content-center items-center gap-10 py-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <div className="w-full max-w-sm">
        <h1 className="text-[2.5rem]!">Electricity Bidding Market</h1>
        <form onSubmit={handleSubmit} className="mt-8 grid gap-4">
          {error && <Notice ok={false}>{error}</Notice>}
          <div className="field">
            <label htmlFor="username">Username</label>
            <input id="username" name="username" autoComplete="username" className="input" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" autoComplete="current-password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary mt-2 w-full">
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
        <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 border-t pt-4 text-sm">
          <dt className="text-dim">NSO Admin</dt><dd className="m">admin / admin123</dd>
          <dt className="text-dim">Plant</dt><dd className="m">plant1 / admin123</dd>
        </dl>
      </div>
      <div className="figure-box on-paper mx-auto w-full max-w-md lg:max-w-none">
        <Terrain intensity={0.7} label="A field of pillars that rise around the pointer" />
      </div>
    </main>
  );
}
