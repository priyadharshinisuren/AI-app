import { Bell, Search, Wallet, X } from 'lucide-react';
import { useShopOn } from '../context/ShopOnContext';
import { BRAND_ASSETS } from '../data/catalog';
import { formatCurrency } from '../lib/validation';
import type { AppTab } from '../types/shopon';

const DESKTOP_NAV: { id: AppTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'explore', label: 'Explore' },
  { id: 'sell', label: 'Sell' },
  { id: 'cart', label: 'Cart' },
  { id: 'account', label: 'Account' },
];

export function HeaderNav() {
  const {
    user,
    profile,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    cart,
    unreadCount,
    setWalletOpen,
    setNotificationsOpen,
    signInWithGoogle,
  } = useShopOn();

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <>
      {/* Desktop Top Bar (Strict 3-Zone Contract: Brand | 5 Nav Links | 1 Primary Action) */}
      <header className="hidden md:block sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF007A] rounded-lg"
            aria-label="ShopOn Home"
          >
            <img
              src={BRAND_ASSETS.logo}
              alt="ShopOn"
              referrerPolicy="no-referrer"
              className="h-9 w-auto object-contain"
            />
          </button>

          <nav className="flex items-center gap-7" aria-label="Primary navigation">
            {DESKTOP_NAV.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF007A] rounded ${
                    isActive
                      ? 'text-[#FF007A] font-semibold'
                      : 'text-slate-600 hover:text-[#11111F]'
                  }`}
                >
                  {item.id === 'cart' && cartCount > 0 ? `Cart (${cartCount})` : item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-[13px] h-[2.5px] bg-[#FF007A] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => setActiveTab('sell')}
                className="h-10 px-5 rounded-full shopon-gradient text-white text-sm font-semibold whitespace-nowrap shrink-0 shadow-sm transition-transform active:scale-[0.98]"
              >
                Go Live
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="h-10 px-5 rounded-full shopon-gradient text-white text-sm font-semibold whitespace-nowrap shrink-0 shadow-sm transition-transform active:scale-[0.98]"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Desktop Search & Utility Sub-bar (keeps Header strictly 3-zone while making Search, Wallet, Alerts 1-click reachable) */}
      <div className="hidden md:block bg-[#F8F9FB] border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-[#FF007A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab !== 'home' && activeTab !== 'explore') {
                  setActiveTab('explore');
                }
              }}
              placeholder="Search SHOPON live shows, cards, sneakers, sellers..."
              className="w-full h-10 pl-10 pr-9 rounded-full bg-white border border-slate-200 text-sm text-[#11111F] placeholder:text-slate-400 focus:outline-none focus:border-[#FF007A] focus:ring-2 focus:ring-[#FF007A]/15 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWalletOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-3.5 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-sm font-medium text-[#11111F] whitespace-nowrap shrink-0 transition-colors"
            >
              <Wallet className="w-4 h-4 text-[#11111F]" />
              <span className="font-mono tabular-nums text-xs font-semibold">
                {profile ? formatCurrency(profile.walletBalance) : 'Wallet'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-[#11111F] transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF007A] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Compact Sticky Top Bar (matches ShopOn mobile screenshots: Search SHOPON + Wallet + Bell) */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="px-3.5 h-14 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#FF007A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab !== 'home' && activeTab !== 'explore') {
                  setActiveTab('explore');
                }
              }}
              placeholder="Search SHOPON"
              className="w-full h-10 pl-10 pr-8 rounded-full bg-[#F3F4F6] border border-slate-200/80 text-sm text-[#11111F] placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-[#FF007A]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setWalletOpen(true)}
            aria-label="Open Wallet"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#11111F] hover:bg-slate-100 active:scale-95 transition-transform"
          >
            <Wallet className="w-5 h-5" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            aria-label="Open Notifications"
            className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#11111F] hover:bg-slate-100 active:scale-95 transition-transform"
          >
            <Bell className="w-5 h-5" strokeWidth={1.9} />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#FF007A] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>
    </>
  );
}
