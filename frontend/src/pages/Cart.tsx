import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowRight, Trash2 } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { CartItem } from '../components/order/CartItem';
import { OrderSummary } from '../components/order/OrderSummary';
import { Button } from '../components/ui/Button';

export const Cart: React.FC = () => {
  const { items, clearCart } = useCartStore();

  return (
    <div className="min-h-screen pt-20 pb-16 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="py-8 mb-8 border-b border-charcoal-600 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-display font-bold text-cream">Your Cart</h1>
            <p className="text-cream/50 mt-1">{items.length} item{items.length !== 1 ? 's' : ''}</p>
          </div>
          {items.length > 0 && (
            <button
              onClick={clearCart}
              className="flex items-center gap-2 text-red-400/60 hover:text-red-400 text-sm transition-colors"
            >
              <Trash2 size={15} /> Clear all
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="text-center py-24">
            <ShoppingBag size={72} className="mx-auto text-charcoal-500 mb-6" />
            <h2 className="text-cream text-2xl font-display font-semibold mb-3">Your cart is empty</h2>
            <p className="text-cream/50 mb-8">Add some delicious South Indian dishes to get started.</p>
            <Link to="/menu">
              <Button icon={<ArrowRight size={18} />}>Browse Menu</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {items.map((ci) => (
                <CartItem key={ci.item.id} cartItem={ci} />
              ))}
              <div className="mt-6">
                <Link to="/menu" className="text-gold text-sm hover:text-amber-400 transition-colors">
                  + Add more items
                </Link>
              </div>
            </div>
            <div>
              <OrderSummary />
              <Link to="/checkout" className="mt-4 block">
                <Button size="lg" className="w-full" icon={<ArrowRight size={18} />}>
                  Proceed to Checkout
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
