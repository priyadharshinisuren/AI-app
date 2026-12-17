import { Compass, Home, PlusCircle, ShoppingCart } from 'lucide-react';
import { useShopOn } from '../context/ShopOnContext';
import type { AppTab } from '../types/shopon';

export function MobileBottomNav() {
  const { activeTab, setActiveTab, cart, profile, user } = useShopOn();
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const accountInitial = (profile?.displayName || user?.displayName || 'C').charAt(0).toUpperCase();

  const items: { id: AppTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'explore', label: 'Explore' },
    { id: 'sell', label: 'Sell' },
    { id: 'cart', label: 'Cart' },
    { id: 'account', label: 'Account' },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 pb-safe"
    >
      <div className="grid grid-cols-5 items-center h-[58px]">
        {items.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className="relative flex flex-col items-center justify-center min-h-[48px] gap-0.5 text-[11px] font-medium transition-colors"
            >
              {item.id === 'home' && (
                <Home
                  className={`w-[22px] h-[22px] ${isActive ? 'text-[#FF007A] fill-[#FF007A]' : 'text-slate-600'}`}
                  strokeWidth={isActive ? 2.2 : 1.8}
                />
              )}
              {item.id === 'explore' && (
                <Compass
                  className={`w-[22px] h-[22px] ${isActive ? 'text-[#FF007A]' : 'text-slate-600'}`}
                  strokeWidth={isActive ? 2.3 : 1.8}
                />
              )}
              {item.id === 'sell' && (
                <PlusCircle
                  className={`w-[24px] h-[24px] ${isActive ? 'text-[#FF007A]' : 'text-[#11111F]'}`}
                  strokeWidth={2}
                />
              )}
              {item.id === 'cart' && (
                <span className="relative">
                  <ShoppingCart
                    className={`w-[22px] h-[22px] ${isActive ? 'text-[#FF007A]' : 'text-slate-600'}`}
                    strokeWidth={isActive ? 2.2 : 1.8}
                  />
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#FF007A] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {cartCount}
                    </span>
                  )}
                </span>
              )}
              {item.id === 'account' && (
                <span
                  className={`w-[22px] h-[22px] rounded-full flex items-center justify-center text-[11px] font-bold text-white ${
                    isActive ? 'bg-[#FF007A]' : 'bg-[#3B82F6]'
                  }`}
                >
                  {accountInitial}
                </span>
              )}
              <span className={isActive ? 'text-[#FF007A] font-semibold' : 'text-slate-600'}>
                {item.label}
              </span>
              {isActive && (
                <span className="absolute bottom-0.5 w-10 h-[2.5px] rounded-full bg-[#FF007A]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
