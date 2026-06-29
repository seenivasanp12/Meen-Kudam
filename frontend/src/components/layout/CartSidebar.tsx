import React from 'react';
import { X, ShoppingBag, Trash2, Plus, Minus, ArrowRight, ShoppingCart, Lock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCartStore }   from '../../store/cartStore';
import { useCart }        from '../../hooks/useCart';
import { useUserStore }   from '../../store/userStore';
import { formatPrice, FREE_DELIVERY_THRESHOLD } from '../../utils/timeUtils';

export const CartSidebar: React.FC = () => {
  const { isOpen, setCartOpen, items, updateQuantity, removeItem, clearCart } = useCartStore();
  const { subtotal, deliveryFee, tax, total } = useCart();
  const { isLoggedIn } = useUserStore();
  const navigate = useNavigate();

  const amountToFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  const handleCheckout = () => {
    setCartOpen(false);
    if (!isLoggedIn) {
      navigate('/login?redirect=/checkout');
    } else {
      navigate('/checkout');
    }
  };

  return (
    <>
      {/* ── Backdrop ───────────────────────────────────────── */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
          onClick={() => setCartOpen(false)}
        />
      )}

      {/* ── Drawer ─────────────────────────────────────────── */}
      <aside
        className={`fixed top-0 right-0 h-full w-full max-w-[22rem] bg-zinc-950 border-l border-zinc-800 z-50 flex flex-col transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={19} className="text-amber-500" />
            <h2 className="text-base font-semibold text-zinc-100 font-display">
              Your Cart
            </h2>
            {items.length > 0 && (
              <span className="text-xs text-zinc-500">
                {items.reduce((s, ci) => s + ci.quantity, 0)} item{items.reduce((s, ci) => s + ci.quantity, 0) !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                onClick={clearCart}
                className="text-xs text-zinc-600 hover:text-red-400 transition-colors px-2 py-1 rounded-lg hover:bg-red-950/30"
              >
                Clear all
              </button>
            )}
            <button
              onClick={() => setCartOpen(false)}
              className="p-1.5 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Free-delivery progress bar */}
        {items.length > 0 && amountToFreeDelivery > 0 && (
          <div className="px-5 py-3 bg-zinc-900/60 border-b border-zinc-800/60">
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-[11px] text-zinc-400">
                Add <span className="text-amber-400 font-semibold">{formatPrice(amountToFreeDelivery)}</span> more for free delivery
              </p>
              <span className="text-[10px] text-zinc-600">
                {formatPrice(FREE_DELIVERY_THRESHOLD)} threshold
              </span>
            </div>
            <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100)}%` }}
              />
            </div>
          </div>
        )}
        {items.length > 0 && amountToFreeDelivery === 0 && (
          <div className="px-5 py-2.5 bg-green-950/40 border-b border-green-900/30 flex items-center gap-2">
            <span className="text-green-400 text-sm">🎉</span>
            <p className="text-green-400 text-xs font-medium">You&apos;ve unlocked free delivery!</p>
          </div>
        )}

        {/* ── Items list ──────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {items.length === 0 ? (
            /* Empty cart illustration */
            <div className="flex flex-col items-center justify-center h-full text-center gap-5 py-16">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-zinc-900 border-2 border-zinc-800 flex items-center justify-center">
                  <ShoppingCart size={40} className="text-zinc-700" />
                </div>
                <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-amber-500/10 border-2 border-amber-500/20 flex items-center justify-center">
                  <span className="text-sm">🍽️</span>
                </div>
              </div>
              <div>
                <p className="text-zinc-200 font-semibold text-base">Your cart is empty</p>
                <p className="text-zinc-500 text-sm mt-1.5 max-w-[15rem] mx-auto leading-relaxed">
                  Add some delicious dishes from our menu to get started
                </p>
              </div>
              <Link
                to="/menu"
                onClick={() => setCartOpen(false)}
                className="flex items-center gap-2 px-5 py-2.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm rounded-xl hover:bg-amber-500/20 transition-colors"
              >
                Browse Menu <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            items.map((ci) => {
              const lineTotal = ci.item.price * ci.quantity;
              return (
                <div
                  key={ci.item.id}
                  className="flex gap-3 bg-zinc-900 rounded-2xl p-3 border border-zinc-800 hover:border-zinc-700 transition-colors group"
                >
                  {/* Thumbnail */}
                  <div className="relative shrink-0 w-[68px] h-[68px] rounded-xl overflow-hidden">
                    <img
                      src={ci.item.image}
                      alt={ci.item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={e => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=200';
                      }}
                    />
                    {/* Veg dot */}
                    <div className={`absolute top-1 left-1 w-3 h-3 rounded-sm border flex items-center justify-center ${
                      ci.item.isVeg ? 'border-green-500 bg-green-950' : 'border-red-500 bg-red-950'
                    }`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${ci.item.isVeg ? 'bg-green-500' : 'bg-red-500'}`} />
                    </div>
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <p className="text-zinc-100 text-sm font-medium leading-snug line-clamp-2">
                      {ci.item.name}
                    </p>
                    <p className="text-zinc-600 text-[11px] mt-0.5">{ci.item.nameInTamil}</p>

                    <div className="flex items-center justify-between mt-2.5 gap-2">
                      {/* Qty controls */}
                      <div className="flex items-center bg-zinc-800 rounded-lg overflow-hidden">
                        <button
                          onClick={() => updateQuantity(ci.item.id, ci.quantity - 1)}
                          className="px-2 py-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700 transition-colors"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-zinc-100 text-sm font-semibold w-7 text-center select-none">
                          {ci.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(ci.item.id, ci.quantity + 1)}
                          className="px-2 py-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700 transition-colors"
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      {/* Item total + remove */}
                      <div className="flex items-center gap-2">
                        <span className="text-amber-500 font-semibold text-sm">
                          {formatPrice(lineTotal)}
                        </span>
                        <button
                          onClick={() => removeItem(ci.item.id)}
                          className="p-1 text-zinc-700 hover:text-red-400 transition-colors rounded"
                          title="Remove"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ── Footer — bill breakdown + checkout ─────────── */}
        {items.length > 0 && (
          <div className="px-5 py-4 border-t border-zinc-800 bg-zinc-950 space-y-4">

            {/* Bill breakdown */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-zinc-400">
                <span>Item total</span>
                <span className="text-zinc-200">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Delivery</span>
                {deliveryFee === 0 ? (
                  <span className="text-green-400 font-medium">Free 🎉</span>
                ) : (
                  <span className="text-zinc-200">{formatPrice(deliveryFee)}</span>
                )}
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Taxes &amp; charges (5%)</span>
                <span className="text-zinc-200">{formatPrice(tax)}</span>
              </div>
              <div className="flex justify-between text-zinc-100 font-semibold text-base pt-2.5 border-t border-zinc-800">
                <span>Total</span>
                <span className="text-amber-500">{formatPrice(total)}</span>
              </div>
            </div>

            {/* CTA */}
            <button
              onClick={handleCheckout}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-zinc-900 font-bold rounded-xl transition-colors shadow-lg shadow-amber-900/30"
            >
              {isLoggedIn ? (
                <><ArrowRight size={17} /> Proceed to Checkout</>
              ) : (
                <><Lock size={15} /> Login to Checkout</>
              )}
            </button>
          </div>
        )}
      </aside>
    </>
  );
};
