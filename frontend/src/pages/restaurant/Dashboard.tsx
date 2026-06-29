import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut, RefreshCw, Download, ChevronLeft, ChevronRight,
  CheckCircle2, XCircle, Clock, Package, Truck, BadgeCheck,
  AlertCircle,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { rApi }                   from '../../utils/restaurantApi';
import { useRestaurantStore }     from '../../store/restaurantStore';
import { getSocket, destroySocket } from '../../utils/socket';

// ─── Types ────────────────────────────────────────────────────────────────────
interface HistoryEntry {
  status:    string;
  timestamp: string;
  note?:     string;
}

interface KitchenOrder {
  _id:            string;
  orderNumber:    string;
  status:         'pending' | 'confirmed' | 'preparing' | 'ready' | 'out_for_delivery' | 'delivered' | 'cancelled';
  items:          Array<{ name: string; nameInTamil?: string; quantity: number; price: number }>;
  totalAmount:    number;
  paymentMethod:  'razorpay' | 'cod';
  paymentStatus:  string;
  createdAt:      string;
  estimatedDeliveryTime?: string;
  specialInstructions?:   string;
  statusHistory?: HistoryEntry[];
  userId?:        { _id: string; name?: string; phone?: string } | string;
  deliveryAddress?: { street: string; city: string };
}

interface Stats {
  ordersToday:  number;
  revenueToday: number;
  avgPrepMin:   number;
}

// ─── Audio ────────────────────────────────────────────────────────────────────
let _audioCtx: AudioContext | null = null;

function playBeep() {
  try {
    if (!_audioCtx) {
      _audioCtx = new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    const ctx = _audioCtx;
    if (ctx.state === 'suspended') ctx.resume();

    const beep = (freq: number, startDelay: number, dur: number) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type          = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + startDelay;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.35, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    };

    beep(880,  0,    0.18);
    beep(1100, 0.22, 0.18);
    beep(1320, 0.44, 0.30);
  } catch {
    // audio unavailable
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmt(amount: number) {
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function getCustomer(order: KitchenOrder): string {
  if (!order.userId || typeof order.userId === 'string') return 'Guest';
  return order.userId.name || order.userId.phone || 'Guest';
}

function getConfirmedAt(order: KitchenOrder): string | null {
  if (!order.statusHistory) return null;
  return order.statusHistory.find(h => h.status === 'confirmed')?.timestamp ?? null;
}

function toDateInput(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Ticks every second — shows elapsed time since `since`. Turns red after warnAfterMin. */
const ElapsedTimer: React.FC<{ since: string; warnAfterMin?: number }> = ({
  since, warnAfterMin = 5,
}) => {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick(n => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const diffMs = Date.now() - new Date(since).getTime();
  const mins   = Math.floor(diffMs / 60_000);
  const secs   = Math.floor((diffMs % 60_000) / 1000);
  const isRed  = mins >= warnAfterMin;

  return (
    <span className={`font-mono text-xs font-bold tabular-nums ${isRed ? 'text-red-400' : 'text-zinc-500'}`}>
      {mins}:{String(secs).padStart(2, '0')}
    </span>
  );
};

/** Countdown to 25-min prep target, starting from when order was confirmed. */
const PrepCountdown: React.FC<{ confirmedAt: string }> = ({ confirmedAt }) => {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick(n => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsed   = Date.now() - new Date(confirmedAt).getTime();
  const targetMs  = 25 * 60_000;
  const remaining = targetMs - elapsed;
  const isOverdue = remaining < 0;
  const absMs     = Math.abs(remaining);
  const mins      = Math.floor(absMs / 60_000);
  const secs      = Math.floor((absMs % 60_000) / 1000);

  return (
    <span className={`font-mono text-xs font-bold tabular-nums ${isOverdue ? 'text-red-400' : 'text-emerald-400'}`}>
      {isOverdue ? '+' : ''}{mins}:{String(secs).padStart(2, '0')}
    </span>
  );
};

/** Status badge used in history table. */
const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const cfg: Record<string, { label: string; cls: string }> = {
    pending:          { label: 'Pending',      cls: 'bg-zinc-800 text-zinc-400' },
    confirmed:        { label: 'Confirmed',    cls: 'bg-blue-950 text-blue-400 border border-blue-800/40' },
    preparing:        { label: 'Preparing',    cls: 'bg-amber-950 text-amber-400 border border-amber-800/40' },
    ready:            { label: 'Ready',        cls: 'bg-green-950 text-green-400 border border-green-800/40' },
    out_for_delivery: { label: 'Out',          cls: 'bg-purple-950 text-purple-400 border border-purple-800/40' },
    delivered:        { label: 'Delivered',    cls: 'bg-emerald-950 text-emerald-500 border border-emerald-800/40' },
    cancelled:        { label: 'Cancelled',    cls: 'bg-red-950 text-red-400 border border-red-800/40' },
  };
  const { label, cls } = cfg[status] ?? { label: status, cls: 'bg-zinc-800 text-zinc-400' };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide ${cls}`}>
      {label}
    </span>
  );
};

// ─── Order Card ───────────────────────────────────────────────────────────────
interface OrderCardProps {
  order:          KitchenOrder;
  onStatus:       (id: string, status: string) => Promise<void>;
  loadingId:      string | null;
}

const OrderCard: React.FC<OrderCardProps> = ({ order, onStatus, loadingId }) => {
  const isBusy    = loadingId === order._id;
  const confirmedAt = getConfirmedAt(order);

  const Btn: React.FC<{
    onClick: () => void;
    cls: string;
    disabled?: boolean;
    children: React.ReactNode;
  }> = ({ onClick, cls, disabled, children }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isBusy}
      className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${cls}`}
    >
      {children}
    </button>
  );

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-sm hover:border-zinc-700 transition-colors">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <p className="text-amber-400 font-mono text-sm font-bold">{order.orderNumber}</p>
          <p className="text-zinc-300 text-sm font-medium mt-0.5">{getCustomer(order)}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-zinc-100 font-bold text-sm">{fmt(order.totalAmount)}</p>
          <div className="flex items-center gap-1.5 justify-end mt-0.5">
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
              order.paymentMethod === 'cod'
                ? 'bg-green-950 text-green-400'
                : 'bg-blue-950 text-blue-400'
            }`}>
              {order.paymentMethod === 'cod' ? 'COD' : 'PAID'}
            </span>
            {order.status === 'confirmed' && (
              <ElapsedTimer since={order.createdAt} warnAfterMin={5} />
            )}
            {order.status === 'preparing' && confirmedAt && (
              <PrepCountdown confirmedAt={confirmedAt} />
            )}
          </div>
        </div>
      </div>

      {/* Items */}
      <ul className="space-y-1 mb-3">
        {order.items.map((item, i) => (
          <li key={i} className="flex items-baseline justify-between gap-2">
            <span className="text-zinc-300 text-xs truncate">
              <span className="text-zinc-500 font-medium">{item.quantity}×</span> {item.name}
            </span>
            <span className="text-zinc-600 text-xs shrink-0">{fmt(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>

      {/* Special instructions */}
      {order.specialInstructions && (
        <p className="text-zinc-600 text-[11px] italic mb-3 border-l-2 border-zinc-700 pl-2 leading-relaxed">
          {order.specialInstructions}
        </p>
      )}

      {/* Delivery address (compact) */}
      {order.deliveryAddress && (
        <p className="text-zinc-700 text-[11px] mb-3 truncate">
          📍 {order.deliveryAddress.street}, {order.deliveryAddress.city}
        </p>
      )}

      {/* Action buttons */}
      <div className="flex gap-2">
        {order.status === 'confirmed' && (
          <>
            <Btn
              onClick={() => onStatus(order._id, 'preparing')}
              cls="bg-green-600 hover:bg-green-500 text-white"
            >
              <CheckCircle2 size={13} /> Accept
            </Btn>
            <Btn
              onClick={() => onStatus(order._id, 'cancelled')}
              cls="bg-red-700 hover:bg-red-600 text-white"
            >
              <XCircle size={13} /> Reject
            </Btn>
          </>
        )}

        {order.status === 'preparing' && (
          <Btn
            onClick={() => onStatus(order._id, 'ready')}
            cls="bg-amber-500 hover:bg-amber-400 text-zinc-900 w-full"
          >
            <Package size={13} /> Mark Ready
          </Btn>
        )}

        {order.status === 'ready' && (
          <>
            <Btn
              onClick={() => onStatus(order._id, 'out_for_delivery')}
              cls="bg-purple-600 hover:bg-purple-500 text-white"
            >
              <Truck size={13} /> Assign Delivery
            </Btn>
            <Btn
              onClick={() => onStatus(order._id, 'delivered')}
              cls="bg-blue-600 hover:bg-blue-500 text-white"
            >
              <BadgeCheck size={13} /> Handed Over
            </Btn>
          </>
        )}
      </div>

      {isBusy && (
        <div className="mt-2 flex items-center gap-1.5 text-zinc-500 text-[11px]">
          <RefreshCw size={11} className="animate-spin" /> Updating…
        </div>
      )}
    </div>
  );
};

// ─── Column ───────────────────────────────────────────────────────────────────
const KdsColumn: React.FC<{
  title:       string;
  count:       number;
  headerCls:   string;
  icon:        React.ReactNode;
  orders:      KitchenOrder[];
  onStatus:    (id: string, status: string) => Promise<void>;
  loadingId:   string | null;
  emptyLabel:  string;
  newOrderIds: Set<string>;
}> = ({ title, count, headerCls, icon, orders, onStatus, loadingId, emptyLabel, newOrderIds }) => (
  <div className="flex flex-col min-w-0">
    {/* Column header */}
    <div className={`flex items-center justify-between px-4 py-3 rounded-xl mb-3 ${headerCls}`}>
      <div className="flex items-center gap-2">
        {icon}
        <span className="font-bold text-sm">{title}</span>
      </div>
      <span className="text-lg font-mono font-bold">{count}</span>
    </div>

    {/* Cards */}
    <div className="flex flex-col gap-3 overflow-y-auto max-h-[calc(100vh-260px)] pr-1">
      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-zinc-700">
          <AlertCircle size={28} className="mb-2 opacity-50" />
          <p className="text-sm">{emptyLabel}</p>
        </div>
      ) : (
        orders.map(o => (
          <div
            key={o._id}
            className={newOrderIds.has(o._id) ? 'animate-slide-in-right' : ''}
          >
            <OrderCard order={o} onStatus={onStatus} loadingId={loadingId} />
          </div>
        ))
      )}
    </div>
  </div>
);

// ─── History view ─────────────────────────────────────────────────────────────
const HistoryView: React.FC<{ token: string | null }> = () => {
  const [date,       setDate]       = useState(toDateInput(new Date()));
  const [orders,     setOrders]     = useState<KitchenOrder[]>([]);
  const [page,       setPage]       = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading,    setLoading]    = useState(false);

  const fetchHistory = useCallback(async (d: string, p: number) => {
    setLoading(true);
    try {
      const { data } = await rApi.get(`/api/restaurant/orders?date=${d}&page=${p}&limit=30`);
      setOrders(data.data);
      setTotalPages(data.pagination?.totalPages ?? 1);
    } catch {
      toast.error('Failed to load history');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchHistory(date, page);
  }, [date, page, fetchHistory]);

  const exportCSV = () => {
    const headers = ['Order #', 'Customer', 'Items', 'Amount', 'Status', 'Payment', 'Time'];
    const rows    = orders.map(o => [
      o.orderNumber,
      getCustomer(o),
      o.items.map(i => `${i.name} x${i.quantity}`).join('; '),
      o.totalAmount,
      o.status,
      o.paymentMethod,
      new Date(o.createdAt).toLocaleString('en-IN'),
    ]);
    const csv  = [headers, ...rows]
      .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `orders-${date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 mb-5 flex-wrap">
        <div className="flex items-center gap-3">
          <label className="text-zinc-500 text-sm">Date</label>
          <input
            type="date"
            value={date}
            onChange={e => { setDate(e.target.value); setPage(1); }}
            max={toDateInput(new Date())}
            className="bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/60 transition-colors"
          />
        </div>
        <button
          type="button"
          onClick={exportCSV}
          disabled={orders.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16">
          <RefreshCw size={20} className="animate-spin text-zinc-600" />
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 text-zinc-600">
          <p>No orders for {date}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/60">
                {['Order #', 'Customer', 'Items', 'Amount', 'Status', 'Payment', 'Time'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-zinc-500 text-xs font-semibold uppercase tracking-wide whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((o, i) => (
                <tr
                  key={o._id}
                  className={`border-b border-zinc-800/50 transition-colors hover:bg-zinc-800/30 ${
                    i % 2 === 0 ? 'bg-zinc-950' : 'bg-zinc-900/20'
                  }`}
                >
                  <td className="px-4 py-3 font-mono text-amber-400 text-xs whitespace-nowrap">{o.orderNumber}</td>
                  <td className="px-4 py-3 text-zinc-300 whitespace-nowrap">{getCustomer(o)}</td>
                  <td className="px-4 py-3 text-zinc-400 text-xs max-w-[220px]">
                    {o.items.map(it => `${it.name} ×${it.quantity}`).join(', ')}
                  </td>
                  <td className="px-4 py-3 text-zinc-200 font-medium whitespace-nowrap">{fmt(o.totalAmount)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                      o.paymentMethod === 'cod' ? 'bg-green-950 text-green-400' : 'bg-blue-950 text-blue-400'
                    }`}>
                      {o.paymentMethod === 'cod' ? 'COD' : 'Online'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-500 text-xs whitespace-nowrap">
                    {new Date(o.createdAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit', minute: '2-digit', hour12: true,
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-2 rounded-lg border border-zinc-700 text-zinc-400 hover:text-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-zinc-500 text-sm">{page} / {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="p-2 rounded-lg border border-zinc-700 text-zinc-400 hover:text-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

// ─── Main Dashboard ───────────────────────────────────────────────────────────
type Tab = 'queue' | 'history';

export const RestaurantDashboard: React.FC = () => {
  const navigate                             = useNavigate();
  const { isLoggedIn, user, restaurantId, isOpen, setIsOpen, clearAuth } = useRestaurantStore();

  const [activeTab,  setActiveTab]  = useState<Tab>('queue');
  const [orders,     setOrders]     = useState<KitchenOrder[]>([]);
  const [newOrderIds, setNewOrderIds] = useState<Set<string>>(new Set());
  const [stats,      setStats]      = useState<Stats>({ ordersToday: 0, revenueToday: 0, avgPrepMin: 0 });
  const [loadingId,  setLoadingId]  = useState<string | null>(null);
  const [togglingOpen, setTogglingOpen] = useState(false);
  const [lastPollTime, setLastPollTime] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);

  // Track confirmed order IDs seen so far — beep on new ones (polling path)
  const seenConfirmedIds = useRef(new Set<string>());

  // Auth guard
  useEffect(() => {
    if (!isLoggedIn) navigate('/restaurant/login', { replace: true });
  }, [isLoggedIn, navigate]);

  // ── Poll live queue ──────────────────────────────────────────────────────────
  const pollOrders = useCallback(async () => {
    try {
      const { data } = await rApi.get(
        '/api/restaurant/orders?status=confirmed,preparing,ready&limit=100'
      );
      const fresh: KitchenOrder[] = data.data ?? [];

      // Detect new confirmed orders → play sound
      const confirmedIds = fresh
        .filter(o => o.status === 'confirmed')
        .map(o => o._id);
      const hasNew = confirmedIds.some(id => !seenConfirmedIds.current.has(id));
      if (hasNew && seenConfirmedIds.current.size > 0) {
        // Only beep after first load (don't beep on mount)
        playBeep();
        toast('🔔 New order received!', {
          style: { background: '#1c1917', color: '#fbbf24', border: '1px solid #92400e', borderRadius: '12px' },
        });
      }
      seenConfirmedIds.current = new Set(confirmedIds);

      setOrders(fresh);
      setLastPollTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch {
      // silent — don't show error on every failed poll
    }
  }, []);

  // ── Poll stats (every 30 s) ──────────────────────────────────────────────────
  const pollStats = useCallback(async () => {
    try {
      const { data } = await rApi.get('/api/restaurant/stats');
      setStats(data.data);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    void pollOrders();
    void pollStats();
    const queueId = setInterval(pollOrders, 5_000);
    const statsId = setInterval(pollStats,  30_000);
    return () => { clearInterval(queueId); clearInterval(statsId); };
  }, [isLoggedIn, pollOrders, pollStats]);

  // ── Socket.io: real-time events ──────────────────────────────────────────────
  useEffect(() => {
    if (!isLoggedIn || !restaurantId) return;

    const socket = getSocket();
    socket.connect();

    const onConnect = () => {
      socket.emit('join_restaurant_room', restaurantId);
      setSocketConnected(true);
    };
    const onDisconnect = () => setSocketConnected(false);

    // A brand-new confirmed order (COD or after Razorpay verify)
    const onNewOrder = (order: KitchenOrder) => {
      playBeep();
      toast('🔔 New order received!', {
        style: { background: '#1c1917', color: '#fbbf24', border: '1px solid #92400e', borderRadius: '12px' },
      });
      setOrders(prev => {
        if (prev.some(o => o._id === order._id)) return prev;
        return [{ ...order, status: 'confirmed' }, ...prev];
      });
      // Mark as "new" for slide-in animation; remove flag after 800ms
      setNewOrderIds(prev => new Set([...prev, order._id]));
      setTimeout(() => setNewOrderIds(prev => { const n = new Set(prev); n.delete(order._id); return n; }), 800);
      // Refresh stats so "Orders Today" ticks up
      void pollStats();
    };

    // Status changed — update the card in-place or remove it from queue
    const onStatusUpdated = (payload: { orderId: string; status: string }) => {
      const { orderId, status } = payload;
      const queueStatuses = new Set(['confirmed', 'preparing', 'ready']);
      if (!queueStatuses.has(status)) {
        setOrders(prev => prev.filter(o => o._id !== orderId));
      } else {
        setOrders(prev =>
          prev.map(o => o._id === orderId ? { ...o, status: status as KitchenOrder['status'] } : o)
        );
      }
    };

    socket.on('connect',              onConnect);
    socket.on('disconnect',           onDisconnect);
    socket.on('new_order',            onNewOrder);
    socket.on('order_status_updated', onStatusUpdated);

    if (socket.connected) onConnect();

    return () => {
      socket.off('connect',              onConnect);
      socket.off('disconnect',           onDisconnect);
      socket.off('new_order',            onNewOrder);
      socket.off('order_status_updated', onStatusUpdated);
      destroySocket();
      setSocketConnected(false);
    };
  }, [isLoggedIn, restaurantId, pollStats]);

  // ── Status update ────────────────────────────────────────────────────────────
  const handleStatus = useCallback(async (orderId: string, status: string) => {
    setLoadingId(orderId);
    try {
      await rApi.patch(`/api/orders/${orderId}/status`, { status });
      // Optimistic: remove from queue if terminal/moved-out status
      if (['out_for_delivery', 'delivered', 'cancelled'].includes(status)) {
        setOrders(prev => prev.filter(o => o._id !== orderId));
      } else {
        setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: status as KitchenOrder['status'] } : o));
      }
      toast.success(`Order updated → ${status.replace('_', ' ')}`);
    } catch {
      toast.error('Failed to update order');
    } finally {
      setLoadingId(null);
    }
  }, []);

  // ── Toggle open/closed ───────────────────────────────────────────────────────
  const handleToggleOpen = async () => {
    setTogglingOpen(true);
    try {
      const { data } = await rApi.patch('/api/restaurant/toggle-open', { isOpen: !isOpen });
      setIsOpen(data.data.isOpen);
    } catch {
      toast.error('Failed to update restaurant status');
    } finally {
      setTogglingOpen(false);
    }
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/restaurant/login', { replace: true });
  };

  if (!isLoggedIn) return null;

  // Split orders by status
  const confirmed = orders.filter(o => o.status === 'confirmed');
  const preparing = orders.filter(o => o.status === 'preparing');
  const ready     = orders.filter(o => o.status === 'ready');

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-body">
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: { background: '#18181b', color: '#f4f4f5', border: '1px solid #3f3f46', borderRadius: '12px', fontSize: '13px' },
          success: { iconTheme: { primary: '#f59e0b', secondary: '#18181b' } },
        }}
      />

      {/* ── Top Bar ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800">
        <div className="max-w-screen-2xl mx-auto px-4 py-3">
          <div className="flex items-center gap-4 flex-wrap">
            {/* Brand */}
            <div className="flex items-center gap-2.5 mr-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                <span className="text-base">🍽️</span>
              </div>
              <div>
                <p className="text-zinc-100 font-bold text-sm leading-none">Meen Kudam</p>
                <p className="text-zinc-600 text-[10px]">Kitchen</p>
              </div>
            </div>

            {/* Open/Closed toggle */}
            <button
              type="button"
              onClick={handleToggleOpen}
              disabled={togglingOpen}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-sm transition-all ${
                isOpen
                  ? 'bg-green-950/50 border-green-700/50 text-green-400 hover:bg-green-950'
                  : 'bg-red-950/50 border-red-700/50 text-red-400 hover:bg-red-950'
              } disabled:opacity-60 disabled:cursor-not-allowed`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${isOpen ? 'bg-green-400 shadow-[0_0_6px_#4ade80]' : 'bg-red-400'} ${isOpen ? 'animate-pulse' : ''}`} />
              {isOpen ? 'OPEN' : 'CLOSED'}
            </button>

            {/* Stats */}
            <div className="flex items-center gap-3 ml-auto flex-wrap">
              {[
                { label: 'Orders Today', value: stats.ordersToday, suffix: '' },
                { label: 'Revenue',      value: stats.revenueToday, prefix: '₹' },
                { label: 'Avg Prep',     value: stats.avgPrepMin, suffix: ' min' },
              ].map(s => (
                <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-center min-w-[88px]">
                  <p className="text-zinc-500 text-[10px] uppercase tracking-wide">{s.label}</p>
                  <p className="text-zinc-100 font-bold text-lg leading-tight">
                    {s.prefix ?? ''}{s.label === 'Revenue'
                      ? s.value.toLocaleString('en-IN', { maximumFractionDigits: 0 })
                      : s.value
                    }{s.suffix ?? ''}
                  </p>
                </div>
              ))}

              {/* Logout */}
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-2 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 rounded-xl transition-colors text-sm"
              >
                <LogOut size={15} />
                <span className="hidden sm:inline">{user?.name ?? 'Logout'}</span>
              </button>
            </div>
          </div>

          {/* Tab bar */}
          <div className="flex items-center gap-1 mt-3">
            {(['queue', 'history'] as const).map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900'
                }`}
              >
                {tab === 'queue' ? `Live Queue (${orders.length})` : 'History'}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-2">
              {/* Socket connection dot */}
              <span
                title={socketConnected ? 'Socket connected' : 'Socket disconnected'}
                className={`w-2 h-2 rounded-full shrink-0 ${socketConnected ? 'bg-green-400 shadow-[0_0_5px_#4ade80]' : 'bg-zinc-600 animate-pulse'}`}
              />
              {lastPollTime && (
                <span className="text-zinc-700 text-[11px] flex items-center gap-1">
                  <RefreshCw size={10} /> {lastPollTime}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ── Content ─────────────────────────────────────────────────────────── */}
      <main className="max-w-screen-2xl mx-auto px-4 py-5">

        {/* ── Live Queue ──────────────────────────────────────────────────── */}
        {activeTab === 'queue' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <KdsColumn
              title="New Orders"
              count={confirmed.length}
              headerCls="bg-blue-950/40 border border-blue-800/30 text-blue-300"
              icon={<Clock size={15} />}
              orders={confirmed}
              onStatus={handleStatus}
              loadingId={loadingId}
              emptyLabel="No new orders"
              newOrderIds={newOrderIds}
            />
            <KdsColumn
              title="Preparing"
              count={preparing.length}
              headerCls="bg-amber-950/40 border border-amber-800/30 text-amber-300"
              icon={<RefreshCw size={15} />}
              orders={preparing}
              onStatus={handleStatus}
              loadingId={loadingId}
              emptyLabel="Nothing in prep"
              newOrderIds={new Set()}
            />
            <KdsColumn
              title="Ready for Pickup"
              count={ready.length}
              headerCls="bg-green-950/40 border border-green-800/30 text-green-300"
              icon={<Package size={15} />}
              orders={ready}
              onStatus={handleStatus}
              loadingId={loadingId}
              emptyLabel="No orders ready"
              newOrderIds={new Set()}
            />
          </div>
        )}

        {/* ── History ─────────────────────────────────────────────────────── */}
        {activeTab === 'history' && (
          <HistoryView token={useRestaurantStore.getState().token} />
        )}
      </main>
    </div>
  );
};
