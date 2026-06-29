import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, X, Menu as MenuIcon, ChevronDown, Package, LogOut } from 'lucide-react';
import { useCartStore }  from '../../store/cartStore';
import { useUserStore }  from '../../store/userStore';

// ─── SVG fish logo ────────────────────────────────────────────────────────────
const FishLogo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 32 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden
  >
    <path d="M2 5L9 12L2 19L6 14.5L6 9.5L2 5Z" fill="currentColor" />
    <path d="M9 12C9 8.7 11.5 6 16 6C22 6 30 8.5 30 12C30 15.5 22 18 16 18C11.5 18 9 15.3 9 12Z" fill="currentColor" />
    <path d="M15 11C16 8.5 19 8 21 10" stroke="white" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="23" cy="11" r="1.6" fill="white" opacity="0.55" />
    <circle cx="23" cy="11" r="0.7" fill="#09090b" opacity="0.7" />
  </svg>
);

// ─── Social icons (exported for Footer) ───────────────────────────────────────
export const InstagramIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  </svg>
);

export const FacebookIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

export const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

// ─── User avatar + dropdown ───────────────────────────────────────────────────
const UserDropdown: React.FC = () => {
  const [open, setOpen]       = useState(false);
  const ref                   = useRef<HTMLDivElement>(null);
  const navigate              = useNavigate();
  const { user, clearUser }   = useUserStore();

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Derive initials — prefer name, fall back to last 2 digits of phone
  const initials = user?.name
    ? user.name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : user?.phone?.slice(-2) ?? '?';

  const displayName = user?.name?.trim().split(' ')[0] || 'Account';

  const handleLogout = () => {
    clearUser();
    setOpen(false);
    navigate('/');
  };

  return (
    <div className="relative hidden md:block" ref={ref}>
      {/* Trigger */}
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-zinc-800/60 transition-colors group"
        aria-haspopup="true"
        aria-expanded={open}
      >
        {/* Initials avatar */}
        <div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center text-zinc-900 text-[11px] font-bold leading-none shrink-0 group-hover:bg-amber-400 transition-colors">
          {initials}
        </div>
        <span className="text-sm text-zinc-300 font-medium max-w-[80px] truncate">
          {displayName}
        </span>
        <ChevronDown
          size={14}
          className={`text-zinc-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown panel */}
      <div
        className={`absolute right-0 top-[calc(100%+8px)] w-52 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl overflow-hidden transition-all duration-200 origin-top-right
          ${open ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-1 pointer-events-none'}`}
      >
        {/* User info header */}
        <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/80">
          <p className="text-zinc-200 text-sm font-semibold truncate">{user?.name || 'Welcome!'}</p>
          <p className="text-zinc-500 text-xs mt-0.5 truncate">{user?.phone}</p>
        </div>

        {/* Menu items */}
        <div className="py-1">
          <Link
            to="/order-status"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 transition-colors text-sm"
          >
            <Package size={15} className="text-zinc-500 shrink-0" />
            My Orders
          </Link>
          <Link
            to="/profile"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 transition-colors text-sm"
          >
            <User size={15} className="text-zinc-500 shrink-0" />
            Profile
          </Link>
        </div>

        {/* Logout */}
        <div className="border-t border-zinc-800 py-1">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-red-400 hover:bg-red-950/30 hover:text-red-300 transition-colors text-sm"
          >
            <LogOut size={15} className="shrink-0" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Nav link type ────────────────────────────────────────────────────────────
interface NavLink {
  label: string;
  to:    string;
  hash?: string;
}

const NAV_LINKS: NavLink[] = [
  { label: 'Home',    to: '/'     },
  { label: 'Menu',    to: '/menu' },
  { label: 'About',   to: '/',    hash: 'about'   },
  { label: 'Contact', to: '/',    hash: 'contact' },
];

// ─── Navbar ───────────────────────────────────────────────────────────────────
export const Navbar: React.FC = () => {
  const [scrolled,   setScrolled]   = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location  = useLocation();
  const navigate  = useNavigate();
  const { totalItems, toggleCart }  = useCartStore();
  const { isLoggedIn, user, clearUser } = useUserStore();

  const cartCount = totalItems();
  const isHome    = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMobileOpen(false), [location.pathname, location.hash]);

  const solidBg = !isHome || scrolled;

  const handleNavClick = (link: NavLink) => {
    if (!link.hash) return;
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.getElementById(link.hash!)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else {
      document.getElementById(link.hash!)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const isLinkActive = (link: NavLink): boolean => {
    if (link.hash) return location.pathname === link.to && location.hash === `#${link.hash}`;
    if (link.to === '/') return location.pathname === '/' && !location.hash;
    return location.pathname.startsWith(link.to);
  };

  // Initials for mobile display
  const mobileInitials = user?.name
    ? user.name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : user?.phone?.slice(-2) ?? '?';

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        solidBg
          ? 'bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800/60 shadow-lg shadow-black/30'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* ── Logo ──────────────────────────────────────── */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500 group-hover:bg-amber-400 transition-colors flex items-center justify-center shrink-0">
              <FishLogo className="w-6 h-5 text-zinc-900" />
            </div>
            <div className="leading-none">
              <span className="block text-lg font-display font-bold text-zinc-100 tracking-wide group-hover:text-amber-400 transition-colors">
                Meen Kudam
              </span>
              <span className="block text-[11px] text-amber-500/80 tracking-wide font-normal" style={{ fontFamily: 'serif' }}>
                மீன் குடம்
              </span>
            </div>
          </Link>

          {/* ── Desktop nav links ──────────────────────────── */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map(link => {
              const active = isLinkActive(link);
              if (link.hash) {
                return (
                  <button
                    key={link.label}
                    onClick={() => handleNavClick(link)}
                    className={`relative px-4 py-2 text-sm font-medium transition-colors rounded-lg ${
                      active ? 'text-amber-400' : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50'
                    }`}
                  >
                    {link.label}
                    {active && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-amber-500 rounded-full" />}
                  </button>
                );
              }
              return (
                <Link
                  key={link.label}
                  to={link.to}
                  className={`relative px-4 py-2 text-sm font-medium transition-colors rounded-lg ${
                    active ? 'text-amber-400' : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50'
                  }`}
                >
                  {link.label}
                  {active && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-amber-500 rounded-full" />}
                </Link>
              );
            })}
          </div>

          {/* ── Right actions ──────────────────────────────── */}
          <div className="flex items-center gap-2">

            {/* Desktop: user dropdown or login link */}
            {isLoggedIn ? (
              <UserDropdown />
            ) : (
              <Link
                to="/login"
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-sm text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 rounded-lg transition-colors"
              >
                <User size={16} />
                <span>Login</span>
              </Link>
            )}

            {/* Cart */}
            <button
              onClick={toggleCart}
              className="relative p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 rounded-lg transition-colors"
              aria-label="Open cart"
            >
              <ShoppingCart size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-amber-500 text-zinc-900 text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                  {cartCount > 9 ? '9+' : cartCount}
                </span>
              )}
            </button>

            {/* Hamburger */}
            <button
              onClick={() => setMobileOpen(v => !v)}
              className="md:hidden p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 rounded-lg transition-colors"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileOpen ? <X size={20} /> : <MenuIcon size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile slide-down menu ─────────────────────────── */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ease-out ${
          mobileOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="bg-zinc-950 border-t border-zinc-800/60 px-4 py-4 space-y-1">
          {NAV_LINKS.map(link => {
            const active = isLinkActive(link);
            if (link.hash) {
              return (
                <button
                  key={link.label}
                  onClick={() => handleNavClick(link)}
                  className={`w-full text-left flex items-center px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                    active
                      ? 'bg-amber-500/10 text-amber-400 border-l-2 border-amber-500 pl-3.5'
                      : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                  }`}
                >
                  {link.label}
                </button>
              );
            }
            return (
              <Link
                key={link.label}
                to={link.to}
                className={`flex items-center px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                  active
                    ? 'bg-amber-500/10 text-amber-400 border-l-2 border-amber-500 pl-3.5'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                }`}
              >
                {link.label}
              </Link>
            );
          })}

          {/* Mobile: user section */}
          {isLoggedIn ? (
            <>
              {/* User info */}
              <div className="flex items-center gap-3 px-4 py-3 bg-zinc-900/60 rounded-xl border border-zinc-800 mt-2">
                <div className="w-9 h-9 rounded-full bg-amber-500 flex items-center justify-center text-zinc-900 text-xs font-bold shrink-0">
                  {mobileInitials}
                </div>
                <div className="min-w-0">
                  <p className="text-zinc-200 text-sm font-medium truncate">{user?.name || 'Account'}</p>
                  <p className="text-zinc-600 text-xs truncate">{user?.phone}</p>
                </div>
              </div>
              <Link
                to="/order-status"
                className="flex items-center gap-2 px-4 py-3 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 rounded-xl transition-colors"
              >
                <Package size={17} /> My Orders
              </Link>
              <Link
                to="/profile"
                className="flex items-center gap-2 px-4 py-3 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 rounded-xl transition-colors"
              >
                <User size={17} /> Profile
              </Link>
              <button
                onClick={() => { clearUser(); setMobileOpen(false); navigate('/'); }}
                className="w-full flex items-center gap-2 px-4 py-3 text-red-400 hover:bg-red-950/20 rounded-xl transition-colors"
              >
                <LogOut size={17} /> Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-2 px-4 py-3 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 rounded-xl text-base transition-colors"
            >
              <User size={17} />
              Login / Sign Up
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};
