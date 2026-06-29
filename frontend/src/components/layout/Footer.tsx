import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { restaurant } from '../../data/restaurantData';
import { InstagramIcon, FacebookIcon, WhatsAppIcon } from './Navbar';

// ─── Zomato icon (simplified plate/fork) ─────────────────────────────────────
const ZomatoIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 21.6C6.704 21.6 2.4 17.296 2.4 12S6.704 2.4 12 2.4 21.6 6.704 21.6 12 17.296 21.6 12 21.6zm-4.8-9.6a4.8 4.8 0 109.6 0H7.2z" />
  </svg>
);

const QUICK_LINKS = [
  { to: '/',             label: 'Home'       },
  { to: '/menu',         label: 'Menu'       },
  { to: '/order-status', label: 'Track Order' },
  { to: '/login',        label: 'My Account' },
];

const CURRENT_YEAR = new Date().getFullYear();

// Day groupings for compacted hours display
const HOURS_COMPACT = [
  { days: 'Mon – Thu', hours: '6:00 AM – 11:00 PM' },
  { days: 'Fri – Sun', hours: '6:00 AM – 11:30 PM' },
];

export const Footer: React.FC = () => (
  <footer id="contact" className="bg-zinc-900 border-t border-zinc-800/60 mt-0">

    {/* ── Main grid ──────────────────────────────────── */}
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10">

        {/* ── Brand + social ─────────────────────────── */}
        <div className="md:col-span-4">
          {/* Logo lockup */}
          <Link to="/" className="inline-flex items-center gap-3 mb-5 group">
            <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center shrink-0">
              {/* Inline fish mark */}
              <svg viewBox="0 0 32 24" fill="none" className="w-7 h-5 text-zinc-900" aria-hidden>
                <path d="M2 5L9 12L2 19L6 14.5L6 9.5L2 5Z" fill="currentColor" />
                <path d="M9 12C9 8.7 11.5 6 16 6C22 6 30 8.5 30 12C30 15.5 22 18 16 18C11.5 18 9 15.3 9 12Z" fill="currentColor" />
                <circle cx="23" cy="11" r="1.6" fill="white" opacity="0.5" />
              </svg>
            </div>
            <div>
              <p className="text-xl font-display font-bold text-zinc-100 leading-tight group-hover:text-amber-400 transition-colors">
                Meen Kudam
              </p>
              <p className="text-amber-500/70 text-xs tracking-wide" style={{ fontFamily: 'serif' }}>
                மீன் குடம் · Nagercoil
              </p>
            </div>
          </Link>

          <p className="text-zinc-400 text-sm leading-relaxed max-w-xs mb-5">
            {restaurant.tagline}. Serving the finest coastal cuisine since {restaurant.established}.
          </p>

          {/* Star rating */}
          <div className="flex items-center gap-2 mb-6">
            <span className="text-amber-400 tracking-tighter">★★★★★</span>
            <span className="text-zinc-300 text-sm font-semibold">{restaurant.rating}</span>
            <span className="text-zinc-600 text-sm">({restaurant.reviewCount.toLocaleString()} reviews)</span>
          </div>

          {/* Social links */}
          <div className="flex items-center gap-3">
            <a
              href={restaurant.socialLinks.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 rounded-xl bg-zinc-800 hover:bg-pink-500/20 hover:border-pink-500/40 border border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-pink-400 transition-all"
              aria-label="Instagram"
            >
              <InstagramIcon className="w-4 h-4" />
            </a>
            <a
              href={restaurant.socialLinks.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 rounded-xl bg-zinc-800 hover:bg-blue-500/20 hover:border-blue-500/40 border border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-blue-400 transition-all"
              aria-label="Facebook"
            >
              <FacebookIcon className="w-4 h-4" />
            </a>
            <a
              href={`https://wa.me/919489012345`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 rounded-xl bg-zinc-800 hover:bg-green-500/20 hover:border-green-500/40 border border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-green-400 transition-all"
              aria-label="WhatsApp"
            >
              <WhatsAppIcon className="w-4 h-4" />
            </a>
            <a
              href={restaurant.socialLinks.zomato}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 rounded-xl bg-zinc-800 hover:bg-red-500/20 hover:border-red-500/40 border border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-red-400 transition-all"
              aria-label="Zomato"
            >
              <ZomatoIcon className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* ── Quick links ────────────────────────────── */}
        <div className="md:col-span-2 md:col-start-6">
          <h4 className="text-zinc-200 font-semibold text-sm uppercase tracking-wider mb-5">
            Quick Links
          </h4>
          <ul className="space-y-3">
            {QUICK_LINKS.map(({ to, label }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="text-zinc-400 text-sm hover:text-amber-400 transition-colors flex items-center gap-1.5 group"
                >
                  <span className="w-1 h-1 rounded-full bg-zinc-700 group-hover:bg-amber-500 transition-colors" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* ── Contact info ───────────────────────────── */}
        <div className="md:col-span-4 md:col-start-9">
          <h4 className="text-zinc-200 font-semibold text-sm uppercase tracking-wider mb-5">
            Find Us
          </h4>
          <ul className="space-y-4">
            <li className="flex items-start gap-3 text-sm text-zinc-400">
              <MapPin size={15} className="text-amber-500 mt-0.5 shrink-0" />
              <span className="leading-relaxed">{restaurant.address}</span>
            </li>
            <li className="flex items-center gap-3 text-sm">
              <Phone size={15} className="text-amber-500 shrink-0" />
              <a href={`tel:${restaurant.phone}`} className="text-zinc-400 hover:text-amber-400 transition-colors">
                {restaurant.phone}
              </a>
            </li>
            <li className="flex items-center gap-3 text-sm">
              <Mail size={15} className="text-amber-500 shrink-0" />
              <a href={`mailto:${restaurant.email}`} className="text-zinc-400 hover:text-amber-400 transition-colors">
                {restaurant.email}
              </a>
            </li>
            <li className="flex items-start gap-3 text-sm">
              <Clock size={15} className="text-amber-500 mt-0.5 shrink-0" />
              <div className="space-y-1">
                {HOURS_COMPACT.map(({ days, hours }) => (
                  <div key={days} className="text-zinc-400">
                    <span className="text-zinc-500 text-xs">{days}: </span>
                    {hours}
                  </div>
                ))}
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>

    {/* ── Divider ────────────────────────────────────── */}
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="h-px bg-gradient-to-r from-transparent via-zinc-700/50 to-transparent" />
    </div>

    {/* ── Bottom bar ─────────────────────────────────── */}
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-600">
        <p>
          © {CURRENT_YEAR} Meen Kudam. Crafted with ❤️ in Nagercoil, Kanyakumari.
        </p>
        <div className="flex items-center gap-4">
          <span>FSSAI Lic. No. 12423001000123</span>
          <span className="text-zinc-700">·</span>
          <span className="text-zinc-600">GST: 33AADCM1234Q1Z5</span>
        </div>
      </div>
    </div>
  </footer>
);
