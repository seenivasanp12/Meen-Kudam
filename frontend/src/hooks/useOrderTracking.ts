import { useState, useEffect, useRef } from 'react';
import { api }        from '../utils/api';
import { getSocket, destroySocket }  from '../utils/socket';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface OrderHistoryEntry {
  status:    string;
  timestamp: string;
  note?:     string;
}

export interface TrackedOrder {
  _id:            string;
  orderNumber:    string;
  status:         string;
  items:          Array<{ name: string; nameInTamil?: string; quantity: number; price: number }>;
  totalAmount:    number;
  paymentMethod:  string;
  paymentStatus:  string;
  createdAt:      string;
  estimatedDeliveryTime?: string;
  specialInstructions?:   string;
  statusHistory?:  OrderHistoryEntry[];
  restaurantId?:   string;
  deliveryAddress?: { street: string; city: string };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useOrderTracking(orderId: string | null) {
  const [order,     setOrder]     = useState<TrackedOrder | null>(null);
  const [connected, setConnected] = useState(false);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState<string | null>(null);

  // Stable ref so the socket listener closure doesn't capture a stale orderId
  const orderIdRef = useRef(orderId);
  orderIdRef.current = orderId;

  // Fetch initial order state
  useEffect(() => {
    if (!orderId) { setLoading(false); return; }
    setLoading(true);
    setError(null);

    api.get(`/api/orders/${orderId}`)
      .then(({ data }) => setOrder(data.data as TrackedOrder))
      .catch(() => setError('Order not found or access denied'))
      .finally(() => setLoading(false));
  }, [orderId]);

  // Socket: join room + live updates
  useEffect(() => {
    if (!orderId) return;

    const socket = getSocket();
    socket.connect();

    const onConnect = () => {
      socket.emit('join_order_room', orderId);
      setConnected(true);
    };

    const onDisconnect = () => setConnected(false);

    const onStatusUpdate = (payload: {
      orderId: string;
      status:  string;
      timestamp: string;
      estimatedDeliveryTime?: string | null;
    }) => {
      if (payload.orderId !== orderIdRef.current) return;
      setOrder(prev => {
        if (!prev) return prev;
        const newEntry: OrderHistoryEntry = {
          status:    payload.status,
          timestamp: payload.timestamp,
        };
        return {
          ...prev,
          status: payload.status,
          estimatedDeliveryTime:
            payload.estimatedDeliveryTime ?? prev.estimatedDeliveryTime,
          statusHistory: [...(prev.statusHistory ?? []), newEntry],
        };
      });
    };

    socket.on('connect',              onConnect);
    socket.on('disconnect',           onDisconnect);
    socket.on('order_status_updated', onStatusUpdate);

    // If already connected (e.g. hot-reload) join immediately
    if (socket.connected) onConnect();

    return () => {
      socket.off('connect',              onConnect);
      socket.off('disconnect',           onDisconnect);
      socket.off('order_status_updated', onStatusUpdate);
      destroySocket();
    };
  }, [orderId]);

  return { order, connected, loading, error };
}
