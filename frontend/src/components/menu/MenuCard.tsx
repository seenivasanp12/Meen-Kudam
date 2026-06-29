import React from 'react';
import { Plus, Minus, Clock, Star } from 'lucide-react';
import type { MenuItem } from '../../types';
import { useCartStore } from '../../store/cartStore';
import { formatPrice } from '../../utils/timeUtils';
import { Badge } from '../ui/Badge';
import toast from 'react-hot-toast';

interface MenuCardProps {
  item: MenuItem;
}

export const MenuCard: React.FC<MenuCardProps> = ({ item }) => {
  const { items, addItem, updateQuantity } = useCartStore();
  const cartItem = items.find((ci) => ci.item.id === item.id);
  const qty = cartItem?.quantity ?? 0;

  const handleAdd = () => {
    addItem(item);
    toast.success(`${item.name} added to cart`, {
      style: { background: '#18181b', color: '#fafafa', border: '1px solid #3f3f46' },
      iconTheme: { primary: '#f59e0b', secondary: '#18181b' },
    });
  };

  return (
    <div className="group bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-amber-500/30 hover:shadow-xl hover:shadow-amber-500/5 transition-all duration-300">
      {/* Image */}
      <div className="relative h-[200px] overflow-hidden">
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/80 via-transparent to-transparent" />

        {/* Veg / Non-veg indicator */}
        <div
          className={`absolute top-3 left-3 w-5 h-5 rounded border-2 flex items-center justify-center ${
            item.isVeg
              ? 'border-green-500 bg-green-900/50'
              : 'border-red-500 bg-red-900/50'
          }`}
        >
          <div className={`w-2 h-2 rounded-full ${item.isVeg ? 'bg-green-500' : 'bg-red-500'}`} />
        </div>

        {/* Badges */}
        <div className="absolute top-3 right-3 flex flex-col gap-1 items-end">
          {item.isChefSpecial && <Badge variant="chef">Chef's Special</Badge>}
          {item.isBestseller && <Badge variant="bestseller">★ Bestseller</Badge>}
          {item.originalPrice && (
            <Badge variant="offer">
              {Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)}% OFF
            </Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="mb-1.5">
          <h3 className="text-zinc-100 font-semibold text-base leading-snug">{item.name}</h3>
          <p className="text-amber-500/60 text-xs mt-0.5">{item.nameInTamil}</p>
        </div>

        <p className="text-zinc-400 text-xs leading-relaxed mb-3 line-clamp-2">{item.description}</p>

        {/* Meta row */}
        <div className="flex items-center gap-3 mb-3 text-xs text-zinc-500">
          <span className="flex items-center gap-1">
            <Clock size={11} /> {item.prepTime} min
          </span>
          {item.isSpicy && (
            <span className="text-orange-400/80">🌶️ Spicy</span>
          )}
          <span className="flex items-center gap-1">
            <Star size={10} className="fill-amber-400 text-amber-400" />
            {item.rating}
            <span className="text-zinc-600">({item.reviewCount})</span>
          </span>
        </div>

        {/* Price + add/qty controls */}
        <div className="flex items-center justify-between">
          <div>
            <span className="text-amber-500 font-bold text-lg">{formatPrice(item.price)}</span>
            {item.originalPrice && (
              <span className="text-zinc-600 text-sm line-through ml-2">
                {formatPrice(item.originalPrice)}
              </span>
            )}
          </div>

          {qty === 0 ? (
            <button
              onClick={handleAdd}
              className="flex items-center gap-1.5 px-4 py-1.5 border border-amber-500 text-amber-500 text-sm font-medium rounded-lg hover:bg-amber-500 hover:text-zinc-900 transition-colors"
            >
              <Plus size={15} /> Add
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-amber-500 rounded-lg">
              <button
                onClick={() => updateQuantity(item.id, qty - 1)}
                className="p-1.5 text-zinc-900 hover:bg-amber-600 rounded-l-lg transition-colors"
              >
                <Minus size={14} />
              </button>
              <span className="text-zinc-900 font-bold text-sm w-5 text-center">{qty}</span>
              <button
                onClick={() => updateQuantity(item.id, qty + 1)}
                className="p-1.5 text-zinc-900 hover:bg-amber-600 rounded-r-lg transition-colors"
              >
                <Plus size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
