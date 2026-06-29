import { useCartStore } from '../store/cartStore';
import { getDeliveryFee, getTax } from '../utils/timeUtils';

export function useCart() {
  const store = useCartStore();
  const subtotal = store.subtotal();
  const deliveryFee = getDeliveryFee(subtotal);
  const tax = getTax(subtotal);
  const total = subtotal + deliveryFee + tax;

  return {
    ...store,
    subtotal,
    deliveryFee,
    tax,
    total,
  };
}
