import React from 'react';
import { Plus, Minus, Trash2 } from 'lucide-react';
import type { CartItem as CartItemType } from '../../types';
import { useCartStore } from '../../store/cartStore';
import { formatPrice } from '../../utils/timeUtils';

interface CartItemProps {
  cartItem: CartItemType;
}

export const CartItem: React.FC<CartItemProps> = ({ cartItem }) => {
  const { updateQuantity, removeItem } = useCartStore();
  const { item, quantity } = cartItem;

  return (
    <div className="flex gap-4 p-4 bg-charcoal-700 border border-charcoal-500 rounded-xl">
      <img
        src={item.image}
        alt={item.name}
        className="w-20 h-20 object-cover rounded-lg shrink-0"
        onError={(e) => {
          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500';
        }}
      />
      <div className="flex-1 min-w-0">
        <h4 className="text-cream font-medium leading-snug">{item.name}</h4>
        <p className="text-cream/50 text-xs mt-0.5 line-clamp-1">{item.description}</p>
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2 bg-charcoal-600 rounded-lg">
            <button
              onClick={() => updateQuantity(item.id, quantity - 1)}
              className="p-1.5 text-cream/70 hover:text-cream"
            >
              <Minus size={14} />
            </button>
            <span className="text-cream font-semibold text-sm w-6 text-center">{quantity}</span>
            <button
              onClick={() => updateQuantity(item.id, quantity + 1)}
              className="p-1.5 text-cream/70 hover:text-cream"
            >
              <Plus size={14} />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-gold font-semibold">{formatPrice(item.price * quantity)}</span>
            <button
              onClick={() => removeItem(item.id)}
              className="p-1.5 text-red-400/60 hover:text-red-400 transition-colors"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
