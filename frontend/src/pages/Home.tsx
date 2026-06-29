import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, Star, Clock, Calendar, Users,
  UtensilsCrossed, ChevronRight, Plus, Minus,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { useTimeSlot }            from '../hooks/useTimeSlot';
import { menuItems, getItemsByMealPeriod } from '../data/menuData';
import { restaurant }             from '../data/restaurantData';
import { MenuCard }               from '../components/menu/MenuCard';
import { useCartStore }           from '../store/cartStore';
import { formatPrice }            from '../utils/timeUtils';
import type { MenuItem }          from '../types';

// ─── Typewriter hook ──────────────────────────────────────────────────────────
type Phase = 'typing' | 'pausing' | 'deleting';

function useTypewriter(
  words: string[],
  typingSpeed  = 75,
  deletingSpeed = 45,
  pauseMs      = 2400,
) {
  const [state, setState] = useState<{ text: string; wordIdx: number; phase: Phase }>({
    text: '', wordIdx: 0, phase: 'typing',
  });

  useEffect(() => {
    const { text, wordIdx, phase } = state;
    const word = words[wordIdx % words.length];

    if (phase === 'typing') {
      const next = word.slice(0, text.length + 1);
      const t = setTimeout(
        () => setState({ text: next, wordIdx, phase: next === word ? 'pausing' : 'typing' }),
        typingSpeed,
      );
      return () => clearTimeout(t);
    }

    if (phase === 'pausing') {
      const t = setTimeout(
        () => setState({ text, wordIdx, phase: 'deleting' }),
        pauseMs,
      );
      return () => clearTimeout(t);
    }

    // deleting
    const next = word.slice(0, text.length - 1);
    const t = setTimeout(
      () => setState({
        text: next,
        wordIdx: next === '' ? (wordIdx + 1) % words.length : wordIdx,
        phase:   next === '' ? 'typing' : 'deleting',
      }),
      deletingSpeed,
    );
    return () => clearTimeout(t);
  }, [state, words, typingSpeed, deletingSpeed, pauseMs]);

  return state.text;
}

// ─── Floating background particles ───────────────────────────────────────────
const PARTICLES = [
  { left: '3%',  top: '12%', size: 5,  delay: 0,    dur: 7  },
  { left: '8%',  top: '72%', size: 3,  delay: 1.5,  dur: 9  },
  { left: '14%', top: '38%', size: 7,  delay: 0.6,  dur: 6  },
  { left: '19%', top: '85%', size: 4,  delay: 2.2,  dur: 11 },
  { left: '25%', top: '8%',  size: 6,  delay: 1.1,  dur: 8  },
  { left: '31%', top: '55%', size: 3,  delay: 3.1,  dur: 7  },
  { left: '36%', top: '22%', size: 8,  delay: 0.4,  dur: 10 },
  { left: '42%', top: '78%', size: 4,  delay: 2.7,  dur: 6  },
  { left: '47%', top: '42%', size: 5,  delay: 1.4,  dur: 9  },
  { left: '52%', top: '91%', size: 3,  delay: 0.8,  dur: 7  },
  { left: '57%', top: '18%', size: 6,  delay: 1.9,  dur: 11 },
  { left: '63%', top: '63%', size: 4,  delay: 3.4,  dur: 8  },
  { left: '68%', top: '4%',  size: 7,  delay: 0.3,  dur: 6  },
  { left: '73%', top: '82%', size: 5,  delay: 2.5,  dur: 9  },
  { left: '78%', top: '47%', size: 3,  delay: 1.0,  dur: 7  },
  { left: '83%', top: '14%', size: 6,  delay: 3.8,  dur: 10 },
  { left: '87%', top: '67%', size: 4,  delay: 0.7,  dur: 6  },
  { left: '91%', top: '30%', size: 8,  delay: 2.0,  dur: 8  },
  { left: '94%', top: '89%', size: 3,  delay: 1.3,  dur: 11 },
  { left: '97%', top: '52%', size: 5,  delay: 0.2,  dur: 7  },
  { left: '11%', top: '50%', size: 4,  delay: 2.9,  dur: 9  },
  { left: '44%', top: '10%', size: 6,  delay: 1.7,  dur: 6  },
  { left: '60%', top: '35%', size: 3,  delay: 3.6,  dur: 8  },
  { left: '75%', top: '95%', size: 7,  delay: 0.5,  dur: 11 },
] as const;

// ─── Bestseller compact card (horizontal scroll only) ─────────────────────────
const BestsellerCard: React.FC<{ item: MenuItem }> = ({ item }) => {
  const { items, addItem, updateQuantity } = useCartStore();
  const qty = items.find(ci => ci.item.id === item.id)?.quantity ?? 0;

  const handleAdd = () => {
    addItem(item);
    toast.success(`${item.name} added!`, {
      style:     { background: '#18181b', color: '#fafafa', border: '1px solid #3f3f46' },
      iconTheme: { primary: '#f59e0b', secondary: '#18181b' },
    });
  };

  return (
    <div className="shrink-0 w-[175px] bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-500/5 hover:scale-[1.02] transition-all duration-300 group">
      {/* Image */}
      <div className="relative h-[120px] overflow-hidden">
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          onError={e => {
            (e.target as HTMLImageElement).src =
              'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/80 to-transparent" />
        {/* veg dot */}
        <div
          className={`absolute top-2 left-2 w-4 h-4 rounded border-2 flex items-center justify-center ${
            item.isVeg ? 'border-green-500 bg-green-950/70' : 'border-red-500 bg-red-950/70'
          }`}
        >
          <div className={`w-1.5 h-1.5 rounded-full ${item.isVeg ? 'bg-green-500' : 'bg-red-500'}`} />
        </div>
        {/* bestseller badge */}
        <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-amber-500/90 rounded text-[9px] font-bold text-zinc-900 uppercase tracking-wide">
          Hot
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <p className="text-zinc-100 text-xs font-semibold leading-snug line-clamp-2 mb-1">{item.name}</p>
        <div className="flex items-center gap-1 mb-2">
          <Star size={9} className="fill-amber-400 text-amber-400" />
          <span className="text-zinc-400 text-[10px]">{item.rating}</span>
          <span className="text-zinc-600 text-[10px]">({item.reviewCount})</span>
        </div>

        <div className="flex items-center justify-between gap-1">
          <span className="text-amber-500 font-bold text-sm">{formatPrice(item.price)}</span>
          {qty === 0 ? (
            <button
              onClick={handleAdd}
              className="flex items-center gap-0.5 px-2 py-1 bg-amber-500 hover:bg-amber-600 text-zinc-900 text-[11px] font-bold rounded-lg transition-colors"
            >
              <Plus size={10} /> Add
            </button>
          ) : (
            <div className="flex items-center bg-amber-500 rounded-lg overflow-hidden">
              <button
                onClick={() => updateQuantity(item.id, qty - 1)}
                className="px-1.5 py-1 text-zinc-900 hover:bg-amber-600 transition-colors"
              >
                <Minus size={10} />
              </button>
              <span className="text-zinc-900 text-[11px] font-bold w-4 text-center">{qty}</span>
              <button
                onClick={() => updateQuantity(item.id, qty + 1)}
                className="px-1.5 py-1 text-zinc-900 hover:bg-amber-600 transition-colors"
              >
                <Plus size={10} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Stat card ────────────────────────────────────────────────────────────────
const StatCard: React.FC<{ icon: React.ElementType; value: string; label: string }> = ({
  icon: Icon, value, label,
}) => (
  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-center group hover:border-amber-500/30 hover:bg-zinc-900/80 transition-all duration-300">
    <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-4 group-hover:bg-amber-500/20 transition-colors">
      <Icon size={22} className="text-amber-500" />
    </div>
    <p className="text-3xl font-display font-bold text-amber-500 mb-1">{value}</p>
    <p className="text-zinc-400 text-sm leading-snug">{label}</p>
  </div>
);

// ─── Main page ────────────────────────────────────────────────────────────────
const PERIOD_LABEL: Record<string, string> = {
  breakfast: 'Breakfast',
  lunch:     'Lunch',
  evening:   'Evening Snacks',
  dinner:    'Dinner',
};

const PERIOD_EMOJI: Record<string, string> = {
  breakfast: '☀️',
  lunch:     '🌤️',
  evening:   '🌆',
  dinner:    '🌙',
  all:       '🔁',
};

const periodPills = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch',     label: 'Lunch'     },
  { key: 'evening',   label: 'Evening'   },
  { key: 'dinner',    label: 'Dinner'    },
  { key: 'all',       label: 'All Day'   },
] as const;

export const Home: React.FC = () => {
  const { period, greeting, timeLabel, emoji, bannerMessage, liveClock } = useTimeSlot();
  const navigate  = useNavigate();
  const typeText  = useTypewriter(restaurant.specialties);

  const bestsellers  = menuItems.filter(i => i.isBestseller).slice(0, 6);
  const periodItems  = getItemsByMealPeriod(period).slice(0, 8);

  // ── Highlights ──────────────────────────────────────────────
  const highlights = [
    { icon: Calendar,         value: `Since ${restaurant.established}`, label: `${new Date().getFullYear() - restaurant.established} years of culinary legacy` },
    { icon: Star,             value: `${restaurant.rating}★`,           label: `${restaurant.reviewCount.toLocaleString()} verified reviews`                 },
    { icon: Users,            value: restaurant.reviewCount.toLocaleString(), label: 'Happy customers & counting'                                                 },
    { icon: UtensilsCrossed,  value: '50+',                             label: 'Signature dishes on the menu'                                                  },
  ];

  // ── Cuisine highlights ───────────────────────────────────────
  const cuisineCards = [
    { emoji: '🦐', name: 'Fresh Seafood',      desc: 'Daily catch from Kanyakumari coast', cat: 'Seafood'      },
    { emoji: '🍚', name: 'Biryani & Rice',      desc: 'Seeraga samba dum-cooked perfection', cat: 'Biryani'    },
    { emoji: '🍛', name: 'South Indian Curries', desc: 'Chettinad spices, coastal soul',    cat: 'Curries'     },
    { emoji: '☀️', name: 'Traditional Breakfast', desc: 'Dosa, Idli, Appam & more',         cat: 'Breakfast'   },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">

      {/* ═══════════════════════════════════════════════════════
          1 ▸ HERO SECTION
      ═══════════════════════════════════════════════════════ */}
      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-zinc-950">

        {/* Floating ambient particles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
          {PARTICLES.map((p, i) => (
            <div
              key={i}
              className={`absolute rounded-full bg-amber-500 ${i % 3 === 0 ? 'animate-float-slow' : 'animate-float'}`}
              style={{
                left:              p.left,
                top:               p.top,
                width:             p.size,
                height:            p.size,
                animationDelay:    `${p.delay}s`,
                animationDuration: `${p.dur}s`,
                opacity:           0,
              }}
            />
          ))}
        </div>

        {/* Ambient glow blobs */}
        <div className="absolute top-1/3 left-1/4 w-96 h-96 rounded-full bg-amber-600/6 blur-3xl animate-glow-pulse pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-amber-500/4 blur-3xl animate-glow-pulse pointer-events-none" style={{ animationDelay: '1.5s' }} />

        {/* Content */}
        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto pt-24 pb-16">

          {/* Award chips */}
          <div className="flex flex-wrap justify-center gap-2 mb-10">
            {restaurant.awards.slice(0, 3).map(award => (
              <span
                key={award}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/30 rounded-full text-amber-400 text-xs font-medium"
              >
                🏆 {award}
              </span>
            ))}
          </div>

          {/* Restaurant name */}
          <h1 className="font-display font-bold leading-none mb-3 select-none">
            <span className="block text-[clamp(3.5rem,12vw,7.5rem)] text-zinc-100 tracking-tight">
              Meen
            </span>
            <span className="block text-[clamp(3.5rem,12vw,7.5rem)] text-amber-500 tracking-tight">
              Kudam
            </span>
          </h1>

          {/* Tamil name */}
          <p className="font-display text-zinc-400 text-2xl md:text-3xl mb-6 tracking-wide">
            மீன் குடம்
          </p>

          {/* Typewriter tagline */}
          <div className="h-8 mb-2 flex items-center justify-center">
            <p className="text-zinc-300 text-lg md:text-xl">
              Try our legendary{' '}
              <span className="text-amber-400 font-semibold">
                {typeText}
                <span className="animate-blink text-amber-500 ml-0.5">|</span>
              </span>
            </p>
          </div>

          {/* Legacy line */}
          <p className="text-zinc-500 text-xs tracking-[0.25em] uppercase mb-8">
            Nagercoil&apos;s Most Celebrated Restaurant Since {restaurant.established}
          </p>

          {/* Star rating */}
          <div className="inline-flex items-center gap-2 bg-zinc-900/60 border border-zinc-800 rounded-full px-5 py-2.5 mb-10">
            <span className="text-amber-400 tracking-tighter text-lg">★★★★★</span>
            <span className="text-zinc-100 font-bold">{restaurant.rating}</span>
            <span className="text-zinc-500 text-sm">({restaurant.reviewCount.toLocaleString()} reviews)</span>
          </div>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/menu">
              <button className="inline-flex items-center gap-2 px-8 py-4 bg-amber-500 hover:bg-amber-600 text-zinc-900 font-bold text-base rounded-xl transition-colors shadow-lg shadow-amber-500/20">
                Order Now <ArrowRight size={18} />
              </button>
            </Link>
            <Link to="/menu">
              <button className="inline-flex items-center gap-2 px-8 py-4 border-2 border-amber-500/50 text-amber-400 hover:bg-amber-500/10 hover:border-amber-500 font-semibold text-base rounded-xl transition-all">
                View Full Menu <ChevronRight size={18} />
              </button>
            </Link>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-zinc-600">
          <span className="text-[10px] tracking-[0.3em] uppercase">Scroll</span>
          <div className="w-px h-10 bg-gradient-to-b from-zinc-500 to-transparent animate-pulse" />
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          2 ▸ TIME-AWARE GREETING BANNER
      ═══════════════════════════════════════════════════════ */}
      <section className="animate-slide-in-down bg-gradient-to-r from-amber-950/80 via-amber-900/60 to-amber-950/80 border-y border-amber-700/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl" role="img" aria-label={period}>{emoji}</span>
            <div>
              <p className="text-amber-100 font-semibold text-base leading-tight">{bannerMessage}</p>
              <p className="text-amber-400/70 text-xs mt-0.5">{restaurant.deliveryTime} · Free delivery above ₹399</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Clock size={15} className="text-amber-500" />
            <span className="text-amber-200 font-mono font-semibold text-base tracking-wider">{liveClock}</span>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          3 ▸ TODAY'S BESTSELLERS — horizontal scroll
      ═══════════════════════════════════════════════════════ */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Heading */}
          <div className="flex items-end justify-between mb-6">
            <div>
              <p className="text-amber-500 text-xs uppercase tracking-widest font-semibold mb-1">🔥 Trending</p>
              <h2 className="text-2xl md:text-3xl font-display font-bold text-zinc-100">Today's Bestsellers</h2>
            </div>
            <Link
              to="/menu"
              className="hidden sm:flex items-center gap-1.5 text-amber-500 text-sm hover:text-amber-400 transition-colors"
            >
              View all <ArrowRight size={15} />
            </Link>
          </div>

          {/* Scroll container */}
          <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-hide -mx-4 px-4">
            {bestsellers.map(item => (
              <BestsellerCard key={item.id} item={item} />
            ))}
          </div>

          <div className="mt-4 sm:hidden text-center">
            <Link to="/menu" className="text-amber-500 text-sm hover:text-amber-400">
              View all bestsellers →
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          4 ▸ CURRENT MEAL PERIOD MENU
      ═══════════════════════════════════════════════════════ */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-zinc-900/40 border-y border-zinc-800/60">
        <div className="max-w-7xl mx-auto">
          {/* Heading */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-widest font-semibold mb-1">
                Available Now · {restaurant.deliveryTime}
              </p>
              <h2 className="text-2xl md:text-3xl font-display font-bold text-zinc-100">
                {emoji}&nbsp; {PERIOD_LABEL[period] ?? timeLabel} Menu
              </h2>
              <p className="text-zinc-500 text-sm mt-1">{periodItems.length} items available right now</p>
            </div>
            <Link
              to="/menu"
              className="inline-flex items-center gap-1.5 text-amber-500 hover:text-amber-400 text-sm font-medium transition-colors"
            >
              View all {PERIOD_LABEL[period] ?? timeLabel} items <ArrowRight size={15} />
            </Link>
          </div>

          {/* Grid of MenuCards */}
          {periodItems.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {periodItems.map(item => (
                <MenuCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 text-zinc-500">
              <p className="text-5xl mb-4">🍽️</p>
              <p>No items right now — check back soon!</p>
            </div>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          5 ▸ RESTAURANT HIGHLIGHTS
      ═══════════════════════════════════════════════════════ */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Section header */}
          <div className="text-center mb-12">
            <p className="text-amber-500 text-xs uppercase tracking-widest font-semibold mb-2">Our Story</p>
            <h2 className="text-3xl md:text-4xl font-display font-bold text-zinc-100 mb-3">
              Why Nagercoil Loves Us
            </h2>
            <p className="text-zinc-400 max-w-xl mx-auto text-sm leading-relaxed">
              Since {restaurant.established}, we have been serving the finest coastal cuisine — from the daily catch of the
              Kanyakumari fishermen to your plate.
            </p>
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-12">
            {highlights.map(h => (
              <StatCard key={h.value} icon={h.icon} value={h.value} label={h.label} />
            ))}
          </div>

          {/* Cuisine highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {cuisineCards.map(card => (
              <Link key={card.name} to={`/menu`}>
                <div className="group bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-amber-500/30 hover:bg-zinc-900/70 transition-all duration-300 h-full cursor-pointer">
                  <span className="text-4xl block mb-4">{card.emoji}</span>
                  <h3 className="text-zinc-100 font-semibold text-base mb-1.5 group-hover:text-amber-400 transition-colors">
                    {card.name}
                  </h3>
                  <p className="text-zinc-500 text-sm leading-relaxed mb-4">{card.desc}</p>
                  <span className="flex items-center gap-1 text-amber-500/60 text-xs group-hover:text-amber-500 transition-colors">
                    Explore <ChevronRight size={12} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          6 ▸ OUR STORY — About section
      ═══════════════════════════════════════════════════════ */}
      <section id="about" className="py-20 px-4 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="max-w-7xl mx-auto">

          {/* Section label */}
          <p className="text-amber-500 text-xs uppercase tracking-widest font-semibold mb-2 text-center">
            Est. {restaurant.established}
          </p>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-zinc-100 text-center mb-14">
            Our Story
          </h2>

          {/* 2-col: story text + image */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center mb-16">
            {/* Text left */}
            <div className="space-y-5 text-zinc-400 text-base leading-relaxed">
              <p>
                In <span className="text-zinc-200 font-medium">1987</span>, K. Devaraj Nadar opened
                Meen Kudam as a humble tea-kadai beside the ancient Nagaraja Temple in Kottar,
                Nagercoil. Three tables, a firewood hearth, and a clay pot of fish curry simmering
                before sunrise — that was the whole operation. Word spread not through advertisements
                but through the honest language of aroma: the rich, tamarind-laced kuzhambu that still
                defines what a Kanyakumari fish curry must smell like.
              </p>
              <p>
                Devaraj&apos;s son, <span className="text-zinc-200 font-medium">Senthil Kumar Nadar</span>,
                trained under masters in Chettinad and brought back bold pepper gravies and slow-cooked
                biryanis without abandoning the restaurant&apos;s coastal roots. Each morning, Senthil
                personally visits{' '}
                <span className="text-zinc-200 font-medium">Colachel fishing harbour</span> — forty
                kilometres south on the Kanyakumari coastline — to select the day&apos;s catch: Vanjaram
                seer fish, Kaaral snappers, blue crab, and tiger prawns whose freshness is
                non-negotiable. What arrives at your table crossed the sea less than six hours before.
              </p>
              <p>
                Today, Meen Kudam seats over <span className="text-zinc-200 font-medium">two hundred
                guests</span> across three floors — yet step into the kitchen and you will still find
                Devaraj&apos;s original clay pot on the corner burner, kept as both tribute and compass.
                Every recipe card is written in Tamil, every spice ground in-house, and every meal ends
                with the same filter coffee that started it all in 1987.
              </p>
            </div>

            {/* Image right */}
            <div className="relative">
              {/* Main image frame */}
              <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-zinc-900 border border-zinc-800">
                <img
                  src="https://source.unsplash.com/800x600/?south-indian-restaurant,traditional-kitchen"
                  alt="Meen Kudam kitchen"
                  className="w-full h-full object-cover"
                  onError={e => {
                    (e.target as HTMLImageElement).src =
                      'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/60 via-transparent to-transparent" />
                {/* Floating since-card */}
                <div className="absolute bottom-4 left-4 bg-zinc-950/90 border border-amber-500/30 rounded-2xl px-4 py-3 backdrop-blur-sm">
                  <p className="text-amber-500 font-display font-bold text-2xl leading-none">{restaurant.established}</p>
                  <p className="text-zinc-400 text-xs mt-0.5">Year founded</p>
                </div>
              </div>

              {/* Small accent image */}
              <div className="hidden sm:block absolute -bottom-6 -right-6 w-36 h-36 rounded-2xl overflow-hidden border-4 border-zinc-950 shadow-2xl">
                <img
                  src="https://source.unsplash.com/300x300/?colachel-harbor,fishing-harbor,india"
                  alt="Colachel fishing harbour"
                  className="w-full h-full object-cover"
                  onError={e => {
                    (e.target as HTMLImageElement).src =
                      'https://images.unsplash.com/photo-1534482421-64566f976cfa?w=300';
                  }}
                />
              </div>

              {/* Amber glow */}
              <div className="absolute -top-4 -left-4 w-24 h-24 rounded-full bg-amber-500/10 blur-2xl pointer-events-none" />
            </div>
          </div>

          {/* Awards timeline — horizontal scroll on mobile */}
          <div>
            <p className="text-zinc-500 text-xs uppercase tracking-widest font-semibold mb-6">
              Milestones &amp; Recognition
            </p>
            <div className="flex gap-0 overflow-x-auto pb-4 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0">
              {[
                { year: '1987', event: 'Founded by K. Devaraj Nadar in Kottar, Nagercoil — three tables, one clay pot' },
                { year: '2003', event: 'First major expansion; restaurant grows to 80 seats, second kitchen added' },
                { year: '2012', event: 'Home delivery launched across Nagercoil town' },
                { year: '2019', event: 'Second floor inaugurated; kitchen capacity doubled to serve 200+ covers' },
                { year: '2020', event: "People's Choice Award — South India Food Festival, Chennai" },
                { year: '2021', event: 'Tamil Nadu Tourism Culinary Heritage Award' },
                { year: '2022', event: 'Times Food Award — Best South Indian Restaurant, Nagercoil' },
                { year: '2023', event: 'Best Seafood Restaurant, Kanyakumari District (4th consecutive year)' },
                { year: '2024', event: 'Zomato Trending Restaurant; 50,000+ orders delivered' },
              ].map((item, idx, arr) => (
                <div key={item.year} className="relative flex flex-col shrink-0 w-52 sm:w-56">
                  {/* Connector line */}
                  <div className="flex items-center mb-3">
                    <div className="w-3 h-3 rounded-full bg-amber-500 shrink-0 z-10" />
                    {idx < arr.length - 1 && (
                      <div className="flex-1 h-px bg-gradient-to-r from-amber-500/50 to-amber-500/10" />
                    )}
                  </div>
                  {/* Card */}
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 mr-4 hover:border-amber-500/30 transition-colors group">
                    <p className="text-amber-500 font-display font-bold text-xl mb-1.5 group-hover:text-amber-400 transition-colors">
                      {item.year}
                    </p>
                    <p className="text-zinc-400 text-xs leading-relaxed">
                      {item.event}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          7 ▸ CATEGORIES QUICK NAV
      ═══════════════════════════════════════════════════════ */}
      <section className="py-14 px-4 sm:px-6 lg:px-8 bg-zinc-900/50 border-t border-zinc-800/60">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-xl font-display font-bold text-zinc-100">Browse by Time</h2>
            <p className="text-zinc-500 text-sm">Find what you're craving right now</p>
          </div>

          <div className="flex flex-wrap gap-3">
            {periodPills.map(pill => (
              <button
                key={pill.key}
                onClick={() => navigate('/menu')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-200 ${
                  pill.key === period
                    ? 'bg-amber-500 border-amber-500 text-zinc-900 shadow-lg shadow-amber-500/20'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-amber-500/40 hover:text-amber-400'
                }`}
              >
                <span>{PERIOD_EMOJI[pill.key]}</span>
                {pill.label}
                {pill.key === period && (
                  <span className="text-[10px] bg-zinc-900/40 text-zinc-900 px-1.5 py-0.5 rounded-full font-bold">
                    Now
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Awards strip */}
          <div className="mt-10 pt-8 border-t border-zinc-800/60">
            <p className="text-zinc-600 text-xs uppercase tracking-widest mb-4">Recognition & Awards</p>
            <div className="flex flex-wrap gap-3">
              {restaurant.awards.map(award => (
                <span
                  key={award}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400 text-xs"
                >
                  🏆 {award}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          CTA BANNER
      ═══════════════════════════════════════════════════════ */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="relative bg-gradient-to-br from-zinc-900 to-zinc-950 border border-amber-500/15 rounded-3xl p-12 text-center overflow-hidden">
            {/* Subtle glow */}
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-transparent pointer-events-none" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />

            <div className="relative">
              <p className="text-amber-500 text-xs uppercase tracking-widest font-semibold mb-4">Ready to Order?</p>
              <h2 className="text-3xl md:text-4xl font-display font-bold text-zinc-100 mb-3">
                Minimum order {formatPrice(restaurant.minOrder)}
              </h2>
              <p className="text-zinc-400 text-sm mb-8 max-w-sm mx-auto leading-relaxed">
                Free delivery above {formatPrice(399)} · Delivering within {restaurant.deliveryRadius} of Nagercoil
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/menu">
                  <button className="inline-flex items-center gap-2 px-8 py-3.5 bg-amber-500 hover:bg-amber-600 text-zinc-900 font-bold rounded-xl transition-colors shadow-lg shadow-amber-500/20">
                    Order Now <ArrowRight size={18} />
                  </button>
                </Link>
                <Link to="/menu">
                  <button className="inline-flex items-center gap-2 px-8 py-3.5 border border-zinc-700 hover:border-amber-500/40 text-zinc-300 hover:text-amber-400 font-semibold rounded-xl transition-all">
                    Explore Menu <ChevronRight size={18} />
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};
