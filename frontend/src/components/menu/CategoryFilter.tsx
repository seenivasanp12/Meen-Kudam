import React from 'react';
import { useMenuStore } from '../../store/menuStore';
import { categories } from '../../data/menuData';
import type { DishCategory } from '../../types';

const categoryEmoji: Record<DishCategory, string> = {
  Breakfast:       '☀️',
  Meals:           '🍽️',
  Seafood:         '🦐',
  Biryani:         '🍚',
  Curries:         '🍛',
  Breads:          '🫓',
  'Kothu Parotta': '🔥',
  Starters:        '🍗',
  Snacks:          '🫘',
  Beverages:       '☕',
  'Fried Rice':    '🥡',
};

export const CategoryFilter: React.FC = () => {
  const { activeCategory, setCategory } = useMenuStore();

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      <button
        onClick={() => setCategory('All')}
        className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
          activeCategory === 'All'
            ? 'bg-gold text-charcoal-800'
            : 'bg-charcoal-700 text-cream/70 border border-charcoal-500 hover:border-gold/40'
        }`}
      >
        All
      </button>
      {categories.map((cat) => (
        <button
          key={cat}
          onClick={() => setCategory(cat as DishCategory)}
          className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            activeCategory === cat
              ? 'bg-gold text-charcoal-800'
              : 'bg-charcoal-700 text-cream/70 border border-charcoal-500 hover:border-gold/40'
          }`}
        >
          <span>{categoryEmoji[cat as DishCategory]}</span>
          {cat}
        </button>
      ))}
    </div>
  );
};
