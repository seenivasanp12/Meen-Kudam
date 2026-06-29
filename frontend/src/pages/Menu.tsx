import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search, X, SlidersHorizontal, ShoppingCart,
  ChevronDown, ChevronUp, Leaf,
} from 'lucide-react';
import { useMenuStore } from '../store/menuStore';
import { useCartStore }  from '../store/cartStore';
import { MenuCard }       from '../components/menu/MenuCard';
import { menuItems, categories } from '../data/menuData';
import { formatPrice }    from '../utils/timeUtils';
import type { MealPeriod, DishCategory } from '../types';
import type { SortOption } from '../store/menuStore';

// ─── Static config ────────────────────────────────────────────────────────────

const PERIOD_TABS: { key: MealPeriod; label: string; emoji: string }[] = [
  { key: 'all',       label: 'All',            emoji: '🍽️' },
  { key: 'breakfast', label: 'Breakfast',      emoji: '☀️'  },
  { key: 'lunch',     label: 'Lunch',          emoji: '🌤️' },
  { key: 'evening',   label: 'Evening Snacks', emoji: '🌆'  },
  { key: 'dinner',    label: 'Dinner',         emoji: '🌙'  },
];

const CATEGORY_EMOJI: Record<DishCategory, string> = {
  'Breakfast':     '☀️',
  'Meals':         '🍽️',
  'Seafood':       '🦐',
  'Biryani':       '🍚',
  'Curries':       '🍛',
  'Breads':        '🫓',
  'Kothu Parotta': '🔥',
  'Starters':      '🍗',
  'Snacks':        '🫘',
  'Beverages':     '☕',
  'Fried Rice':    '🥡',
};

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: 'popular',    label: 'Popular'           },
  { key: 'price_asc',  label: 'Price: Low → High' },
  { key: 'price_desc', label: 'Price: High → Low' },
  { key: 'rating',     label: 'Top Rated'         },
];

// pre-compute total count per period (ignoring other filters, for badge display)
function rawCountForPeriod(period: MealPeriod): number {
  if (period === 'all') return menuItems.length;
  return menuItems.filter(i => i.mealPeriod === period || i.mealPeriod === 'all').length;
}

function applySort(items: ReturnType<typeof menuItems.filter>, sort: SortOption) {
  const arr = [...items];
  switch (sort) {
    case 'price_asc':  return arr.sort((a, b) => a.price - b.price);
    case 'price_desc': return arr.sort((a, b) => b.price - a.price);
    case 'rating':     return arr.sort((a, b) => b.rating - a.rating);
    case 'popular':
    default:
      return arr.sort((a, b) => {
        const score = (i: typeof a) =>
          (i.isBestseller ? 4 : 0) + (i.isChefSpecial ? 2 : 0) + i.rating * 0.5;
        return score(b) - score(a);
      });
  }
}

// ─── Sidebar / bottom-sheet category list ─────────────────────────────────────

interface CategoryListProps {
  activeCategory: DishCategory | 'All';
  availableCategories: DishCategory[];
  countMap: Record<string, number>;
  totalCount: number;
  onSelect: (cat: DishCategory | 'All') => void;
}

const CategoryList: React.FC<CategoryListProps> = ({
  activeCategory, availableCategories, countMap, totalCount, onSelect,
}) => (
  <div className="space-y-1">
    {/* All */}
    <button
      onClick={() => onSelect('All')}
      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
        activeCategory === 'All'
          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
          : 'text-zinc-400 hover:bg-zinc-900/80 hover:text-zinc-200 border border-transparent'
      }`}
    >
      <span className="flex items-center gap-2">
        <span>🍽️</span>
        <span>All Items</span>
      </span>
      <span className={`text-[10px] px-1.5 py-0.5 rounded-full shrink-0 ${
        activeCategory === 'All' ? 'bg-amber-500/20 text-amber-400' : 'bg-zinc-800 text-zinc-500'
      }`}>
        {totalCount}
      </span>
    </button>

    {/* Per-category */}
    {availableCategories.map(cat => {
      const count = countMap[cat] ?? 0;
      if (count === 0) return null;
      const isActive = activeCategory === cat;
      return (
        <button
          key={cat}
          onClick={() => onSelect(cat)}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
            isActive
              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
              : 'text-zinc-400 hover:bg-zinc-900/80 hover:text-zinc-200 border border-transparent'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="shrink-0">{CATEGORY_EMOJI[cat]}</span>
            <span className="truncate">{cat}</span>
          </span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full shrink-0 ${
            isActive ? 'bg-amber-500/20 text-amber-400' : 'bg-zinc-800 text-zinc-500'
          }`}>
            {count}
          </span>
        </button>
      );
    })}
  </div>
);

// ─── Main page ────────────────────────────────────────────────────────────────

export const Menu: React.FC = () => {
  const [searchParams] = useSearchParams();

  const {
    activeCategory, activePeriod, searchQuery, isVegOnly, sortBy,
    setCategory, setPeriod, setSearch, setVegOnly, setSortBy,
    filteredItems,
  } = useMenuStore();

  const { totalItems, toggleCart, subtotal } = useCartStore();
  const cartCount    = totalItems();
  const cartSubtotal = subtotal();

  const [sortOpen, setSortOpen]             = useState(false);
  const [mobileSheetOpen, setMobileSheet]   = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  // honour ?period= query param on first mount
  useEffect(() => {
    const p = searchParams.get('period');
    if (p && ['all', 'breakfast', 'lunch', 'evening', 'dinner'].includes(p)) {
      setPeriod(p as MealPeriod);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // close sort dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // lock body scroll when mobile sheet is open
  useEffect(() => {
    document.body.style.overflow = mobileSheetOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileSheetOpen]);

  // filtered + sorted items
  const items = useMemo(
    () => applySort(filteredItems(), sortBy),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activePeriod, activeCategory, searchQuery, isVegOnly, sortBy],
  );

  // categories available within the current period (for sidebar + bottom sheet)
  const availableCategories = useMemo((): DishCategory[] => {
    const periodItems = menuItems.filter(
      i => activePeriod === 'all' || i.mealPeriod === activePeriod || i.mealPeriod === 'all',
    );
    const cats = new Set(periodItems.map(i => i.category));
    return categories.filter(c => cats.has(c)) as DishCategory[];
  }, [activePeriod]);

  // count per category (from the already-filtered+sorted items)
  const countMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of items) {
      map[item.category] = (map[item.category] ?? 0) + 1;
    }
    return map;
  }, [items]);

  // group items by category for section-headed display
  const categoryGroups = useMemo((): [DishCategory, typeof items][] => {
    if (activeCategory !== 'All') return [];
    return availableCategories
      .map(cat => [cat, items.filter(i => i.category === cat)] as [DishCategory, typeof items])
      .filter(([, catItems]) => catItems.length > 0);
  }, [items, activeCategory, availableCategories]);

  const sortLabel = SORT_OPTIONS.find(s => s.key === sortBy)?.label ?? 'Popular';
  const hasFilters = searchQuery !== '' || activeCategory !== 'All' || isVegOnly;

  const clearAll = () => {
    setSearch('');
    setCategory('All');
    setVegOnly(false);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">

      {/* ══════════════════════════════════════════════════════
          STICKY PAGE HEADER
      ══════════════════════════════════════════════════════ */}
      <div className="sticky top-16 z-30 bg-zinc-950/96 backdrop-blur-md border-b border-zinc-800/80">

        {/* Row 1 — title / search / controls */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center gap-2.5">

          <h1 className="font-display font-bold text-lg text-zinc-100 shrink-0 hidden sm:block mr-2">
            Our Menu
          </h1>

          {/* Search */}
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search dishes…"
              className="w-full bg-zinc-900 border border-zinc-700 text-zinc-100 placeholder-zinc-500 rounded-xl pl-9 pr-9 py-2 text-sm focus:outline-none focus:border-amber-500/60 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Veg-only toggle */}
          <button
            onClick={() => setVegOnly(!isVegOnly)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-medium shrink-0 transition-all ${
              isVegOnly
                ? 'bg-green-500/15 border-green-500/40 text-green-400'
                : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-zinc-300'
            }`}
          >
            <Leaf size={14} />
            <span>Veg Only</span>
          </button>

          {/* Sort dropdown */}
          <div className="relative shrink-0" ref={sortRef}>
            <button
              onClick={() => setSortOpen(v => !v)}
              className="flex items-center gap-1.5 px-3 py-2 bg-zinc-900 border border-zinc-700 hover:border-zinc-600 text-zinc-400 hover:text-zinc-300 text-sm rounded-xl transition-colors"
            >
              <span className="hidden sm:inline text-xs text-zinc-500 mr-0.5">Sort:</span>
              <span className="hidden md:inline">{sortLabel}</span>
              {sortOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
            {sortOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-48 bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl z-50 py-1.5 overflow-hidden">
                {SORT_OPTIONS.map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => { setSortBy(opt.key); setSortOpen(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                      sortBy === opt.key
                        ? 'bg-amber-500/10 text-amber-400'
                        : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Mobile filter sheet trigger */}
          <button
            onClick={() => setMobileSheet(true)}
            className="lg:hidden flex items-center gap-1.5 px-3 py-2 bg-zinc-900 border border-zinc-700 text-zinc-400 text-sm rounded-xl shrink-0 hover:border-zinc-600 transition-colors"
          >
            <SlidersHorizontal size={14} />
            <span className="text-xs">Category</span>
            {activeCategory !== 'All' && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
            )}
          </button>
        </div>

        {/* Row 2 — meal period tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex overflow-x-auto scrollbar-hide -mx-1 px-1">
            {PERIOD_TABS.map(tab => {
              const count    = rawCountForPeriod(tab.key);
              const isActive = activePeriod === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => { setPeriod(tab.key); setCategory('All'); }}
                  className={`relative shrink-0 flex items-center gap-1.5 px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
                    isActive
                      ? 'text-amber-400 border-amber-500'
                      : 'text-zinc-500 border-transparent hover:text-zinc-300 hover:border-zinc-600'
                  }`}
                >
                  <span className="text-base leading-none">{tab.emoji}</span>
                  <span>{tab.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold shrink-0 ${
                    isActive ? 'bg-amber-500/20 text-amber-400' : 'bg-zinc-800/80 text-zinc-600'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          MAIN CONTENT — sidebar + grid
      ══════════════════════════════════════════════════════ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex gap-6">

        {/* ── CATEGORY SIDEBAR (desktop lg+) ─────────────── */}
        <aside className="hidden lg:block w-52 shrink-0">
          <div className="sticky top-[12rem]">
            <p className="text-zinc-600 text-[10px] uppercase tracking-widest font-semibold mb-3 px-1">
              Categories
            </p>
            <CategoryList
              activeCategory={activeCategory}
              availableCategories={availableCategories}
              countMap={countMap}
              totalCount={items.length}
              onSelect={cat => setCategory(cat)}
            />
          </div>
        </aside>

        {/* ── GRID AREA ───────────────────────────────────── */}
        <main className="flex-1 min-w-0">

          {/* Result bar */}
          <div className="flex items-center justify-between mb-5 gap-2">
            <p className="text-zinc-500 text-sm leading-snug">
              <span className="text-zinc-300 font-medium">{items.length}</span>
              {' '}{items.length === 1 ? 'dish' : 'dishes'}
              {activeCategory !== 'All' && (
                <span className="text-amber-500"> · {activeCategory}</span>
              )}
              {isVegOnly && <span className="text-green-500"> · Veg Only</span>}
              {searchQuery && (
                <span className="text-zinc-500"> for &ldquo;{searchQuery}&rdquo;</span>
              )}
            </p>
            {hasFilters && (
              <button
                onClick={clearAll}
                className="flex items-center gap-1 text-xs text-zinc-500 hover:text-amber-400 transition-colors shrink-0"
              >
                <X size={12} /> Clear filters
              </button>
            )}
          </div>

          {/* ── EMPTY STATE ──────────────────────────────── */}
          {items.length === 0 && (
            <div className="text-center py-24">
              <p className="text-6xl mb-5">🍽️</p>
              <h3 className="text-zinc-100 text-xl font-semibold mb-2">No dishes found</h3>
              <p className="text-zinc-500 text-sm mb-7 max-w-xs mx-auto">
                Try adjusting your search, filters, or switch to a different meal period
              </p>
              <button
                onClick={clearAll}
                className="px-6 py-2.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm rounded-xl hover:bg-amber-500/20 transition-colors"
              >
                Clear all filters
              </button>
            </div>
          )}

          {/* ── GROUPED BY CATEGORY (All category selected) ── */}
          {items.length > 0 && activeCategory === 'All' && (
            categoryGroups.map(([cat, catItems]) => (
              <section key={cat} id={`cat-${cat}`} className="mb-10 scroll-mt-48">
                {/* Section heading */}
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-2xl">{CATEGORY_EMOJI[cat]}</span>
                  <div className="min-w-0">
                    <h2 className="text-lg font-display font-bold text-zinc-100 leading-snug">{cat}</h2>
                    <p className="text-zinc-600 text-xs">{catItems.length} item{catItems.length !== 1 ? 's' : ''}</p>
                  </div>
                  <div className="flex-1 h-px bg-gradient-to-r from-zinc-800 to-transparent" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {catItems.map(item => (
                    <MenuCard key={item.id} item={item} />
                  ))}
                </div>
              </section>
            ))
          )}

          {/* ── FLAT GRID (specific category selected) ──── */}
          {items.length > 0 && activeCategory !== 'All' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {items.map(item => (
                <MenuCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ══════════════════════════════════════════════════════
          FLOATING CART FAB — mobile only
      ══════════════════════════════════════════════════════ */}
      {cartCount > 0 && (
        <button
          onClick={toggleCart}
          className="fixed bottom-6 right-4 sm:right-6 lg:hidden z-40 flex items-center gap-2.5 px-4 py-3 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-zinc-900 font-bold rounded-2xl shadow-2xl shadow-amber-900/40 transition-colors"
        >
          <ShoppingCart size={19} />
          <span className="text-sm leading-none">
            {cartCount} item{cartCount !== 1 ? 's' : ''}
          </span>
          <span className="text-xs font-semibold text-zinc-900/70 border-l border-zinc-900/20 pl-2">
            {formatPrice(cartSubtotal)}
          </span>
        </button>
      )}

      {/* ══════════════════════════════════════════════════════
          MOBILE CATEGORY BOTTOM SHEET
      ══════════════════════════════════════════════════════ */}
      {mobileSheetOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={() => setMobileSheet(false)}
          />

          {/* Sheet */}
          <div className="fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-700/80 rounded-t-2xl z-50 max-h-[75vh] flex flex-col animate-slide-up">
            {/* Handle + header */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-zinc-700" />
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800">
              <h3 className="text-zinc-100 font-semibold">Filter by Category</h3>
              <button
                onClick={() => setMobileSheet(false)}
                className="p-1.5 text-zinc-500 hover:text-zinc-200 rounded-lg transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Category list */}
            <div className="overflow-y-auto flex-1 px-4 py-3">
              <CategoryList
                activeCategory={activeCategory}
                availableCategories={availableCategories}
                countMap={countMap}
                totalCount={items.length}
                onSelect={cat => { setCategory(cat); setMobileSheet(false); }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};
