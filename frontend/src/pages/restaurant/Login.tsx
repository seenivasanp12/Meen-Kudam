import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, UtensilsCrossed } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { rApi } from '../../utils/restaurantApi';
import { useRestaurantStore } from '../../store/restaurantStore';

export const RestaurantLogin: React.FC = () => {
  const navigate = useNavigate();
  const { isLoggedIn, setAuth } = useRestaurantStore();

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPwd,  setShowPwd]  = useState(false);
  const [loading,  setLoading]  = useState(false);

  useEffect(() => {
    if (isLoggedIn) navigate('/restaurant/dashboard', { replace: true });
  }, [isLoggedIn, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoading(true);
    try {
      const { data } = await rApi.post('/api/restaurant/login', { email, password });
      setAuth(data.user, data.token, data.restaurant?.isOpen ?? true, data.restaurant?.id);
      navigate('/restaurant/dashboard', { replace: true });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Login failed. Check your credentials.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    'w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 transition-colors';

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#18181b', color: '#f4f4f5',
            border: '1px solid #3f3f46', borderRadius: '12px',
          },
        }}
      />

      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-4">
            <UtensilsCrossed size={28} className="text-amber-400" />
          </div>
          <h1 className="text-2xl font-display font-bold text-zinc-100">Meen Kudam</h1>
          <p className="text-zinc-500 text-sm mt-1">Kitchen Dashboard</p>
        </div>

        {/* Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-6 space-y-4"
        >
          <div>
            <label className="text-zinc-400 text-xs font-medium block mb-1.5">Email</label>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@meenkudam.com"
              className={inputCls}
              required
            />
          </div>

          <div>
            <label className="text-zinc-400 text-xs font-medium block mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`${inputCls} pr-11`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPwd(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                tabIndex={-1}
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !email.trim() || !password}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-900 font-bold rounded-xl transition-colors"
          >
            {loading
              ? <><Loader2 size={17} className="animate-spin" /> Signing in…</>
              : 'Sign In to Kitchen'
            }
          </button>
        </form>

        <p className="text-zinc-700 text-xs text-center mt-5">Restaurant staff only · Customer login at /login</p>
      </div>
    </div>
  );
};
