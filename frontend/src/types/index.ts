// 'all' = available across every meal period
export type MealPeriod = 'breakfast' | 'lunch' | 'evening' | 'dinner' | 'all';

// Excludes 'all' — used for the current clock-based period
export type TimePeriod = Exclude<MealPeriod, 'all'>;

export type DishCategory =
  | 'Breakfast'
  | 'Meals'
  | 'Seafood'
  | 'Biryani'
  | 'Curries'
  | 'Breads'
  | 'Kothu Parotta'
  | 'Starters'
  | 'Snacks'
  | 'Beverages'
  | 'Fried Rice';

export interface MenuItem {
  id: string;
  name: string;
  nameInTamil: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: DishCategory;
  mealPeriod: MealPeriod;
  isVeg: boolean;
  isSpicy: boolean;
  isBestseller: boolean;
  isChefSpecial: boolean;
  rating: number;
  reviewCount: number;
  prepTime: number;
  calories: number;
  image: string;
  tags: string[];
  addons?: { name: string; price: number }[];
}

export interface CartItem {
  item: MenuItem;
  quantity: number;
  specialInstructions?: string;
}

export interface Address {
  id: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  pincode: string;
  isDefault: boolean;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  addresses: Address[];
}

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface Order {
  id: string;
  items: CartItem[];
  status: OrderStatus;
  total: number;
  deliveryFee: number;
  tax: number;
  address: Address;
  placedAt: Date;
  estimatedDelivery?: Date;
  paymentMethod: 'cash' | 'upi' | 'card';
}

export interface TimeSlot {
  period: TimePeriod;
  label: string;
  greeting: string;
  hours: string;
}

export interface Restaurant {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  rating: number;
  reviewCount: number;
  deliveryTime: string;
  minOrder: number;
  deliveryRadius: string;
  openingHours: Record<string, string>;
  socialLinks: Record<string, string>;
  established: number;
  awards: string[];
  specialties: string[];
}
