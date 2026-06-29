import React, { useEffect, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { ShoppingBag, Navigation } from 'lucide-react';
import { formatPrice } from '../utils/timeUtils';

interface ConfirmationState {
  orderId:     string;
  orderNumber: string;
  total:       number;
  eta:         string;   // ISO date string
}

// ─── Pure-CSS animated checkmark ─────────────────────────────────────────────
const CheckmarkAnimation: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.classList.add('animate-in');
  }, []);

  return (
    <>
      <style>{`
        @keyframes ripple {
          0%   { transform: scale(0.8); opacity: 0.6; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        @keyframes circleStroke {
          0%   { stroke-dashoffset: 283; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes checkStroke {
          0%   { stroke-dashoffset: 80; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes popIn {
          0%   { transform: scale(0.5); opacity: 0; }
          70%  { transform: scale(1.05); }
          100% { transform: scale(1);   opacity: 1; }
        }
        .check-circle {
          animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
        }
        .check-ring {
          stroke-dasharray: 283;
          stroke-dashoffset: 283;
          animation: circleStroke 0.6s ease-out 0.3s forwards;
        }
        .check-mark {
          stroke-dasharray: 80;
          stroke-dashoffset: 80;
          animation: checkStroke 0.4s ease-out 0.8s forwards;
        }
        .check-ripple {
          animation: ripple 1.2s ease-out 0.5s infinite;
        }
      `}</style>

      <div className="relative flex items-center justify-center w-28 h-28 mx-auto" ref={containerRef}>
        {/* Ripple ring */}
        <div className="absolute inset-0 rounded-full border-2 border-amber-500/30 check-ripple" />

        {/* Circle + check SVG */}
        <svg viewBox="0 0 100 100" className="w-24 h-24 check-circle" fill="none">
          {/* Green background circle */}
          <circle cx="50" cy="50" r="45" fill="rgba(34,197,94,0.12)" />
          {/* Animated stroke ring */}
          <circle
            cx="50" cy="50" r="45"
            stroke="#22c55e"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="check-ring"
            style={{ transformOrigin: '50px 50px', transform: 'rotate(-90deg)' }}
          />
          {/* Animated checkmark */}
          <polyline
            points="28,52 44,66 72,36"
            stroke="#22c55e"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="check-mark"
          />
        </svg>
      </div>
    </>
  );
};

// ─── Estimated time display ───────────────────────────────────────────────────
function formatETA(etaStr: string): string {
  try {
    const eta  = new Date(etaStr);
    const now  = new Date();
    const diff = Math.round((eta.getTime() - now.getTime()) / 60_000);
    if (diff > 0 && diff < 120) return `${diff}–${diff + 10} min`;
    return eta.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return '35–45 min';
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export const OrderConfirmation: React.FC = () => {
  const location  = useLocation();
  const navigate  = useNavigate();
  const state     = location.state as ConfirmationState | null;

  // If no order state (direct URL navigation), redirect home
  useEffect(() => {
    if (!state?.orderId) {
      navigate('/', { replace: true });
    }
  }, [state, navigate]);

  if (!state?.orderId) return null;

  const { orderNumber, total, eta } = state;
  const etaDisplay = formatETA(eta);

  return (
    <div className="min-h-screen pt-16 pb-20 px-4 bg-zinc-950 flex items-center justify-center">
      {/* Subtle background glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(34,197,94,0.03)_0%,_transparent_60%)] pointer-events-none" />

      <div className="w-full max-w-sm relative">

        {/* Success animation */}
        <div className="text-center mb-8">
          <CheckmarkAnimation />
          <h1 className="text-2xl font-display font-bold text-zinc-100 mt-6">Order Placed!</h1>
          <p className="text-zinc-500 text-sm mt-2">
            Your food is being prepared with love 🍽️
          </p>
        </div>

        {/* Order info card */}
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden mb-5">
          <div className="px-5 py-4 border-b border-zinc-800">
            <p className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Order Number</p>
            <p className="text-amber-400 font-mono font-bold text-lg">{orderNumber}</p>
          </div>

          <div className="grid grid-cols-2 divide-x divide-zinc-800">
            <div className="px-5 py-4">
              <p className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Estimated Delivery</p>
              <p className="text-zinc-100 font-bold">{etaDisplay}</p>
            </div>
            <div className="px-5 py-4">
              <p className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Order Total</p>
              <p className="text-zinc-100 font-bold">{formatPrice(total)}</p>
            </div>
          </div>
        </div>

        {/* ETA banner */}
        <div className="flex items-center gap-3 p-4 bg-amber-500/8 border border-amber-500/20 rounded-xl mb-6">
          <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
            <span className="text-lg">🛵</span>
          </div>
          <div>
            <p className="text-zinc-300 text-sm font-medium">Your delivery partner is on the way</p>
            <p className="text-zinc-500 text-xs mt-0.5">Expected in {etaDisplay}</p>
          </div>
        </div>

        {/* CTA buttons */}
        <div className="space-y-3">
          <Link
            to={`/order-status?id=${state.orderId}`}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-amber-500 hover:bg-amber-400 text-zinc-900 font-bold rounded-xl transition-colors"
          >
            <Navigation size={17} /> Track Order
          </Link>

          <Link
            to="/menu"
            className="w-full flex items-center justify-center gap-2 py-3.5 border border-zinc-700 text-zinc-400 hover:text-zinc-100 hover:border-zinc-500 rounded-xl transition-colors text-sm font-medium"
          >
            <ShoppingBag size={16} /> Continue Shopping
          </Link>
        </div>

        <p className="text-zinc-700 text-xs text-center mt-6">
          Order confirmation will be sent to your registered mobile number
        </p>
      </div>
    </div>
  );
};
