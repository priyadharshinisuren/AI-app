import { AccountView } from './components/AccountView';
import { CartView } from './components/CartView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExploreView } from './components/ExploreView';
import { HeaderNav } from './components/HeaderNav';
import { HomeView } from './components/HomeView';
import { LiveRoomModal } from './components/LiveRoomModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { SellView } from './components/SellView';
import { WalletDrawer } from './components/WalletDrawer';
import { ShopOnProvider, useShopOn } from './context/ShopOnContext';

function ShopOnShell() {
  const { activeTab, toast } = useShopOn();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#11111F]">
      <HeaderNav />

      <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 md:px-6 pt-4 md:pt-6 pb-24 md:pb-12">
        {activeTab === 'home' && <HomeView />}
        {activeTab === 'explore' && <ExploreView />}
        {activeTab === 'sell' && <SellView />}
        {activeTab === 'cart' && <CartView />}
        {activeTab === 'account' && <AccountView />}
      </main>

      <footer className="hidden md:block border-t border-slate-200/80 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between text-xs text-slate-500">
          <span>ShopOn — Watch Live &amp; Bid Every Win</span>
          <span>Live Commerce · Real-Time Auctions · Buyer Protection</span>
        </div>
      </footer>

      <MobileBottomNav />
      <LiveRoomModal />
      <WalletDrawer />
      <NotificationsDrawer />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 -translate-x-1/2 bottom-20 md:bottom-6 z-50 px-4 py-2.5 rounded-full text-xs md:text-sm font-semibold shadow-lg whitespace-nowrap ${
            toast.tone === 'error'
              ? 'bg-red-600 text-white'
              : toast.tone === 'info'
                ? 'bg-[#11111F] text-white'
                : 'bg-[#11111F] text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ShopOnProvider>
        <ShopOnShell />
      </ShopOnProvider>
    </ErrorBoundary>
  );
}
