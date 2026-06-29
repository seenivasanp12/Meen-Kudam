import React from 'react';
import { Tag, Truck } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { formatPrice, FREE_DELIVERY_THRESHOLD } from '../../utils/timeUtils';

export const OrderSummary: React.FC = () => {
  const { subtotal, deliveryFee, tax, total, items } = useCart();

  return (
    <div className="bg-charcoal-700 border border-charcoal-500 rounded-2xl p-5 sticky top-24">
      <h3 className="text-lg font-display font-semibold text-cream mb-5">Order Summary</h3>

      <div className="space-y-3 text-sm">
        {items.map((ci) => (
          <div key={ci.item.id} className="flex justify-between text-cream/70">
            <span className="truncate pr-2">{ci.item.name} × {ci.quantity}</span>
            <span className="shrink-0">{formatPrice(ci.item.price * ci.quantity)}</span>
          </div>
        ))}
      </div>

      <div className="mt-5 pt-5 border-t border-charcoal-500 space-y-2.5 text-sm">
        <div className="flex justify-between text-cream/70">
          <span>Item Total</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        <div className="flex justify-between text-cream/70">
          <span className="flex items-center gap-1.5"><Truck size={14} /> Delivery Fee</span>
          <span>
            {deliveryFee === 0 ? (
              <span className="text-green-400 font-medium">FREE</span>
            ) : (
              formatPrice(deliveryFee)
            )}
          </span>
        </div>
        <div className="flex justify-between text-cream/70">
          <span className="flex items-center gap-1.5"><Tag size={14} /> GST (5%)</span>
          <span>{formatPrice(tax)}</span>
        </div>

        {deliveryFee > 0 && (
          <div className="bg-green-900/30 border border-green-700/30 rounded-lg px-3 py-2 text-xs text-green-400 flex items-center gap-2">
            <Truck size={13} />
            Add {formatPrice(FREE_DELIVERY_THRESHOLD - subtotal)} more for free delivery
          </div>
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-charcoal-500 flex justify-between items-center">
        <span className="text-cream font-semibold text-base">Grand Total</span>
        <span className="text-gold font-bold text-xl">{formatPrice(total)}</span>
      </div>
    </div>
  );
};
