import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Phone, ShoppingBag, MapPin, Clock,
  ChefHat, Package, Bike, CheckCircle2, XCircle,
} from 'lucide-react';
import { useOrderTracking } from '../hooks/useOrderTracking';
import { formatPrice }     from '../utils/timeUtils';
import { restaurant }      from '../data/restaurantData';

// ─── Status pipeline ──────────────────────────────────────────────────────────
const STEPS = [
  { key: 'confirmed',        label: 'Order Confirmed',    desc: 'Restaurant accepted your order', icon: CheckCircle2 },
  { key: 'preparing',        label: 'Preparing',          desc: 'Kitchen is cooking your food',   icon: ChefHat },
  { key: 'ready',            label: 'Ready for Pickup',   desc: 'Order packed and ready',          icon: Package },
  { key: 'out_for_delivery', label: 'On the Way',         desc: 'Delivery partner is en route',    icon: Bike },
  { key: 'delivered',        label: 'Delivered',          desc: 'Enjoy your meal! 🎉',             icon: CheckCircle2 },
] as const;

type StepKey = (typeof STEPS)[number]['key'];

const STATUS_ORDER: Record<string, number> = {
  pending:          -1,
  confirmed:         0,
  preparing:         1,
  ready:             2,
  out_for_delivery:  3,
  delivered:         4,
};

function stepIndexFor(status: string): number {
  return STATUS_ORDER[status] ?? -1;
}

// ─── ETA countdown ────────────────────────────────────────────────────────────
const ETACountdown: React.FC<{ eta: string }> = ({ eta }) => {
  const [display, setDisplay] = useState('');

  useEffect(() => {
    const update = () => {
      const diff = new Date(eta).getTime() - Date.now();
      if (diff <= 0) { setDisplay('Arriving soon!'); return; }
      const mins = Math.floor(diff / 60_000);
      const secs = Math.floor((diff % 60_000) / 1000);
      setDisplay(`${mins}m ${String(secs).padStart(2, '0')}s`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [eta]);

  return <span className="font-mono font-bold text-amber-400 text-2xl">{display}</span>;
};

// ─── Connection dot ───────────────────────────────────────────────────────────
const ConnDot: React.FC<{ connected: boolean }> = ({ connected }) => (
  <span
    title={connected ? 'Live' : 'Reconnecting…'}
    className={`inline-block w-2 h-2 rounded-full ${
      connected ? 'bg-green-400 shadow-[0_0_5px_#4ade80]' : 'bg-zinc-600 animate-pulse'
    }`}
  />
);

// ─── Page ─────────────────────────────────────────────────────────────────────
export const OrderStatus: React.FC = () => {
  const [params]  = useSearchParams();
  const orderId   = params.get('id');

  const { order, connected, loading, error } = useOrderTracking(orderId);

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-zinc-600">
          <div className="w-8 h-8 border-2 border-amber-500/40 border-t-amber-500 rounded-full animate-spin" />
          <p className="text-sm">Loading order…</p>
        </div>
      </div>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error || !order) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center gap-4 px-4 text-center">
        <XCircle size={40} className="text-zinc-700" />
        <p className="text-zinc-400">{error ?? 'Order not found'}</p>
        <Link to="/menu" className="text-amber-400 hover:text-amber-300 text-sm transition-colors">
          Back to Menu →
        </Link>
      </div>
    );
  }

  const isCancelled = order.status === 'cancelled';
  const isDelivered = order.status === 'delivered';
  const currentIdx  = stepIndexFor(order.status);

  // Map statusHistory to a lookup: status → earliest timestamp
  const timestamps: Partial<Record<string, string>> = {};
  (order.statusHistory ?? []).forEach(h => {
    if (!timestamps[h.status]) timestamps[h.status] = h.timestamp;
  });

  return (
    <div className="min-h-screen pt-20 pb-20 px-4 bg-zinc-950">
      <div className="max-w-lg mx-auto pt-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/menu"
            className="flex items-center gap-1.5 text-zinc-500 hover:text-zinc-300 text-sm transition-colors"
          >
            <ArrowLeft size={15} /> Back
          </Link>
          <div className="flex items-center gap-2 text-xs text-zinc-600">
            <ConnDot connected={connected} />
            {connected ? 'Live updates' : 'Reconnecting…'}
          </div>
        </div>

        {/* Order ID + Status headline */}
        <div className="text-center mb-6">
          {isCancelled ? (
            <>
              <XCircle size={44} className="text-red-500/70 mx-auto mb-3" />
              <h1 className="text-2xl font-display font-bold text-zinc-100">Order Cancelled</h1>
            </>
          ) : isDelivered ? (
            <>
              <div className="text-5xl mb-3">🎉</div>
              <h1 className="text-2xl font-display font-bold text-zinc-100">Delivered!</h1>
              <p className="text-zinc-500 text-sm mt-1">Hope you enjoyed your meal</p>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-full bg-amber-500/10 border-2 border-amber-500/30 flex items-center justify-center mx-auto mb-3">
                <Clock size={24} className="text-amber-400 animate-pulse" />
              </div>
              <h1 className="text-xl font-display font-bold text-zinc-100">Tracking Your Order</h1>
            </>
          )}
          <p className="text-amber-400 font-mono font-bold mt-1">{order.orderNumber}</p>
        </div>

        {/* Status stepper */}
        {!isCancelled && (
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5 mb-4">
            {STEPS.map((step, i) => {
              const done    = i <= currentIdx;
              const active  = i === currentIdx && !isDelivered;
              const future  = i > currentIdx;
              const tsRaw   = timestamps[step.key as StepKey];
              const Icon    = step.icon;

              return (
                <div key={step.key} className="flex gap-4">
                  {/* Icon + connector */}
                  <div className="flex flex-col items-center">
                    <div className={`relative w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-500 shrink-0 ${
                      isDelivered && i === STEPS.length - 1
                        ? 'bg-green-500 border-green-500'
                        : done
                          ? 'bg-amber-500 border-amber-500'
                          : active
                            ? 'bg-zinc-900 border-amber-500'
                            : 'bg-zinc-900 border-zinc-700'
                    }`}>
                      <Icon
                        size={16}
                        className={done
                          ? (isDelivered && i === STEPS.length - 1 ? 'text-white' : 'text-zinc-900')
                          : active ? 'text-amber-400' : 'text-zinc-600'
                        }
                      />
                      {/* Pulsing ring for active step */}
                      {active && (
                        <span className="absolute inset-[-4px] rounded-full border-2 border-amber-500/40 animate-ping" />
                      )}
                    </div>
                    {/* Connector line */}
                    {i < STEPS.length - 1 && (
                      <div className={`w-0.5 h-8 mt-1 transition-colors duration-500 ${
                        i < currentIdx ? 'bg-amber-500' : 'bg-zinc-800'
                      }`} />
                    )}
                  </div>

                  {/* Text */}
                  <div className="pb-6 pt-1 min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={`text-sm font-semibold ${
                        done ? 'text-zinc-100' : future ? 'text-zinc-600' : 'text-amber-400'
                      }`}>
                        {step.label}
                      </p>
                      {tsRaw && (
                        <span className="text-zinc-600 text-[10px] shrink-0">
                          {new Date(tsRaw).toLocaleTimeString('en-IN', {
                            hour: '2-digit', minute: '2-digit', hour12: true,
                          })}
                        </span>
                      )}
                    </div>
                    <p className={`text-xs mt-0.5 ${done ? 'text-zinc-500' : 'text-zinc-700'}`}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ETA card */}
        {!isCancelled && !isDelivered && order.estimatedDeliveryTime && (
          <div className="bg-amber-500/8 border border-amber-500/20 rounded-xl p-4 text-center mb-4">
            <p className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Estimated Arrival</p>
            <ETACountdown eta={order.estimatedDeliveryTime} />
            <p className="text-zinc-600 text-xs mt-1">
              {new Date(order.estimatedDeliveryTime).toLocaleTimeString('en-IN', {
                hour: '2-digit', minute: '2-digit', hour12: true,
              })}
            </p>
          </div>
        )}

        {/* Order summary card */}
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4 mb-4">
          <h3 className="text-zinc-400 text-xs uppercase tracking-wider font-semibold mb-3">Order Summary</h3>
          <div className="space-y-1.5 mb-3">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between items-baseline gap-2">
                <span className="text-zinc-300 text-sm">
                  <span className="text-zinc-500 text-xs">{item.quantity}×</span> {item.name}
                </span>
                <span className="text-zinc-500 text-xs shrink-0">{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between items-center pt-3 border-t border-zinc-800">
            <span className="text-zinc-400 text-sm">Total</span>
            <span className="text-amber-400 font-bold">{formatPrice(order.totalAmount)}</span>
          </div>

          {/* Delivery address */}
          {order.deliveryAddress && (
            <div className="flex items-start gap-2 mt-3 pt-3 border-t border-zinc-800">
              <MapPin size={13} className="text-zinc-600 mt-0.5 shrink-0" />
              <p className="text-zinc-500 text-xs leading-relaxed">
                {order.deliveryAddress.street}, {order.deliveryAddress.city}
              </p>
            </div>
          )}

          {/* Special instructions */}
          {order.specialInstructions && (
            <p className="text-zinc-700 text-xs mt-3 italic border-l-2 border-zinc-700 pl-2">
              {order.specialInstructions}
            </p>
          )}
        </div>

        {/* Contact + actions */}
        <div className="space-y-3">
          <a
            href={`tel:${restaurant.phone.replace(/\s/g, '')}`}
            className="w-full flex items-center justify-center gap-2 py-3.5 border border-zinc-700 hover:border-zinc-500 text-zinc-300 hover:text-zinc-100 rounded-xl transition-colors text-sm font-medium"
          >
            <Phone size={15} className="text-amber-400" />
            Call Restaurant · {restaurant.phone}
          </a>

          <Link
            to="/menu"
            className="w-full flex items-center justify-center gap-2 py-3 text-zinc-600 hover:text-zinc-400 text-sm transition-colors"
          >
            <ShoppingBag size={14} /> Order Again
          </Link>
        </div>
      </div>
    </div>
  );
};
