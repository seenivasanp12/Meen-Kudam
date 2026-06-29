import { create } from 'zustand';
import type { MenuItem, DishCategory, MealPeriod } from '../types';
import { menuItems } from '../data/menuData';

export type SortOption = 'popular' | 'price_asc' | 'price_desc' | 'rating';

interface MenuState {
  items: MenuItem[];
  activeCategory: DishCategory | 'All';
  activePeriod: MealPeriod;
  searchQuery: string;
  isVegOnly: boolean;
  sortBy: SortOption;
  setCategory: (category: DishCategory | 'All') => void;
  setPeriod: (period: MealPeriod) => void;
  setSearch: (query: string) => void;
  setVegOnly: (v: boolean) => void;
  setSortBy: (s: SortOption) => void;
  filteredItems: () => MenuItem[];
}

export const useMenuStore = create<MenuState>()((set, get) => ({
  items: menuItems,
  activeCategory: 'All',
  activePeriod: 'all',
  searchQuery: '',
  isVegOnly: false,
  sortBy: 'popular',

  setCategory: (category) => set({ activeCategory: category }),
  setPeriod:   (period)   => set({ activePeriod: period }),
  setSearch:   (query)    => set({ searchQuery: query }),
  setVegOnly:  (v)        => set({ isVegOnly: v }),
  setSortBy:   (s)        => set({ sortBy: s }),

  filteredItems: () => {
    const { items, activeCategory, activePeriod, searchQuery, isVegOnly } = get();
    return items.filter((item) => {
      const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
      const matchesPeriod   = activePeriod === 'all'  || item.mealPeriod === activePeriod || item.mealPeriod === 'all';
      const matchesVeg      = !isVegOnly || item.isVeg;
      const q               = searchQuery.toLowerCase();
      const matchesSearch   = !q
        || item.name.toLowerCase().includes(q)
        || item.description.toLowerCase().includes(q)
        || item.category.toLowerCase().includes(q)
        || item.nameInTamil.includes(q);
      return matchesCategory && matchesPeriod && matchesVeg && matchesSearch;
    });
  },
}));
