import type { TimePeriod, TimeSlot } from '../types';

export const TIME_SLOTS: Record<TimePeriod, TimeSlot> = {
  breakfast: {
    period: 'breakfast',
    label: 'Breakfast',
    greeting: 'Good Morning! Start your day right.',
    hours: '6:00 AM – 11:00 AM',
  },
  lunch: {
    period: 'lunch',
    label: 'Lunch',
    greeting: 'Hungry? Your perfect meal awaits.',
    hours: '11:00 AM – 3:00 PM',
  },
  evening: {
    period: 'evening',
    label: 'Evening Snacks',
    greeting: 'Tea-time! Something crispy and refreshing?',
    hours: '3:00 PM – 7:00 PM',
  },
  dinner: {
    period: 'dinner',
    label: 'Dinner',
    greeting: 'Good Evening! Dine like royalty tonight.',
    hours: '7:00 PM – 11:00 PM',
  },
};

export function getCurrentMealPeriod(): TimePeriod {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 15) return 'lunch';
  if (hour >= 15 && hour < 19) return 'evening';
  return 'dinner';
}

export function getCurrentTimeSlot(): TimeSlot {
  return TIME_SLOTS[getCurrentMealPeriod()];
}

export function formatPrice(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatOrderId(id: string): string {
  return `#MK${id.toUpperCase().slice(0, 6)}`;
}

export function estimateDeliveryTime(): string {
  const mins = Math.floor(Math.random() * 15) + 35;
  return `${mins}–${mins + 10} min`;
}

export const FREE_DELIVERY_THRESHOLD = 399;
export const DELIVERY_FEE = 40;

export function getDeliveryFee(subtotal: number): number {
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
}

export function getTax(subtotal: number): number {
  return Math.round(subtotal * 0.05);
}
