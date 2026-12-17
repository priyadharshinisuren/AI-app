import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  ChevronRight,
  CreditCard,
  Crown,
  FileText,
  Gift,
  HelpCircle,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  MessageSquare,
  Receipt,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useShopOn } from '../context/ShopOnContext';
import { MEDIA_ASSETS } from '../data/catalog';
import { formatCurrency } from '../lib/validation';
import {
  AccountDetailContent,
  AccountMobileSheet,
  DEFAULT_ACCOUNT_LOCAL_STATE,
  getSectionTitle,
  type AccountLocalState,
  type AccountSectionId,
} from './AccountDetailSheet';

export function AccountView() {
  const {
    user,
    profile,
    unreadCount,
    signInWithGoogle,
    signOutUser,
    setActiveTab,
    setNotificationsOpen,
  } = useShopOn();

  const storageKey = `shopon_account_settings_${user?.uid || 'guest'}`;

  const [localState, setLocalState] = useState<AccountLocalState>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? { ...DEFAULT_ACCOUNT_LOCAL_STATE, ...(JSON.parse(raw) as Partial<AccountLocalState>) } : DEFAULT_ACCOUNT_LOCAL_STATE;
    } catch {
      return DEFAULT_ACCOUNT_LOCAL_STATE;
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setLocalState(
        raw
          ? { ...DEFAULT_ACCOUNT_LOCAL_STATE, ...(JSON.parse(raw) as Partial<AccountLocalState>) }
          : DEFAULT_ACCOUNT_LOCAL_STATE,
      );
    } catch {
      setLocalState(DEFAULT_ACCOUNT_LOCAL_STATE);
    }
  }, [storageKey]);

  const updateLocalState = (updater: (prev: AccountLocalState) => AccountLocalState) => {
    setLocalState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const [desktopSection, setDesktopSection] = useState<AccountSectionId>('profile');
  const [mobileSheetSection, setMobileSheetSection] = useState<AccountSectionId | null>(null);

  const openSection = (section: AccountSectionId) => {
    setDesktopSection(section);
    setMobileSheetSection(section);
  };

  const displayHandle = profile?.handle
    ? profile.handle
    : user?.email
      ? user.email.split('@')[0]
      : 'user_guest';
  const avatarLetter = displayHandle.charAt(0).toLowerCase();

  const accountRows: {
    id: AccountSectionId | 'notifications';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    meta?: string;
  }[] = [
    { id: 'account_health', label: 'Account Health', icon: ShieldCheck },
    { id: 'payments', label: 'Payments & Shipping', icon: CreditCard },
    { id: 'gift_cards', label: 'Gift Cards', icon: Gift },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      meta: unreadCount > 0 ? `${unreadCount} unread` : undefined,
    },
    { id: 'password', label: 'Change password', icon: Lock },
    {
      id: 'passkey',
      label: 'Passkey',
      icon: KeyRound,
      meta: localState.passkeyEnabled ? 'On' : undefined,
    },
    { id: 'preferences', label: 'Preferences', icon: Settings },
  ];

  const helpLegalRows: {
    id: AccountSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'contact', label: 'Contact Us', icon: MessageSquare },
    { id: 'reports', label: 'User Reports', icon: AlertTriangle },
    { id: 'tax_exemption', label: 'Sales Tax Exemption', icon: Receipt },
    { id: 'privacy', label: 'Privacy Policy', icon: FileText },
    { id: 'terms', label: 'Terms & Conditions', icon: FileText },
    { id: 'faq', label: "FAQ's", icon: HelpCircle },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left / Mobile Main Column: Matches ShopOn Account Menu */}
      <div className="lg:col-span-7 space-y-6">
        {/* Profile Header (Avatar Circle + Handle + View Profile Pill) */}
        <section className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-full bg-[#2B2B2F] text-white font-display text-3xl font-semibold flex items-center justify-center shrink-0 select-none">
              {avatarLetter}
            </div>
            <div className="min-w-0 space-y-1.5">
              <h1 className="font-display text-xl md:text-2xl font-extrabold text-[#11111F] truncate">
                {displayHandle}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openSection('profile')}
                  className="h-8 px-4 rounded-full bg-[#1C1C22] hover:bg-[#FF007A] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  View Profile
                </button>
                {!user && (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="h-8 px-4 rounded-full shopon-gradient text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Sign in with Google
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Interested in Selling? — Sell in Seconds Promo Card */}
        <section className="relative overflow-hidden rounded-3xl bg-[#F2F3F5] border border-slate-200/80 p-5 md:p-6 text-center">
          {/* Subtle Decorative Corner Product Previews */}
          <img
            src={MEDIA_ASSETS.grailCards}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none select-none hidden sm:block absolute -bottom-4 -left-4 w-24 h-24 rounded-2xl object-cover opacity-80 -rotate-12 shadow-sm"
          />
          <img
            src={MEDIA_ASSETS.audioGear}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none select-none hidden sm:block absolute -top-3 -right-4 w-24 h-24 rounded-2xl object-cover opacity-80 rotate-12 shadow-sm"
          />

          <div className="relative z-10 max-w-md mx-auto space-y-2.5">
            <p className="text-xs font-semibold text-slate-600">Interested in Selling?</p>
            <h2 className="font-display text-2xl md:text-[26px] font-extrabold text-[#11111F] tracking-tight">
              Sell in Seconds
            </h2>
            <p className="text-xs md:text-sm text-slate-700 leading-relaxed">
              Selling live means selling fast. Earn more per hour than on any other marketplace.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => openSection('faq')}
                className="h-11 rounded-full bg-[#DCDFE4] hover:bg-[#CFD3DA] text-[#11111F] font-display font-bold text-sm transition-colors"
              >
                FAQ
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('sell')}
                className="h-11 rounded-full bg-[#FFE100] hover:bg-[#F5D600] text-[#11111F] font-display font-bold text-sm transition-colors"
              >
                Get Started
              </button>
            </div>
          </div>
        </section>

        {/* Account Section */}
        <section className="space-y-3.5">
          <h2 className="font-display text-lg font-extrabold text-[#11111F]">Account</h2>

          {/* 2-Column Highlight Cards: Referrals & Credit + My Rewards */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => openSection('referrals')}
              className={`rounded-2xl bg-white border p-4 text-left space-y-3 transition-colors hover:border-slate-300 ${
                desktopSection === 'referrals' ? 'lg:border-[#FF007A]' : 'border-slate-200/80'
              }`}
            >
              <Users className="w-6 h-6 text-[#11111F]" strokeWidth={1.8} />
              <div className="space-y-0.5">
                <p className="font-display font-bold text-sm text-[#11111F]">Referrals &amp; Credit</p>
                <p className="text-xs text-slate-600">
                  Total Earned:{' '}
                  <span className="font-mono font-bold text-emerald-600 tabular-nums">
                    {formatCurrency(localState.referralEarned)}
                  </span>
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openSection('rewards')}
              className={`rounded-2xl bg-white border p-4 text-left space-y-3 transition-colors hover:border-slate-300 ${
                desktopSection === 'rewards' ? 'lg:border-[#FF007A]' : 'border-slate-200/80'
              }`}
            >
              <Crown className="w-6 h-6 text-[#11111F]" strokeWidth={1.8} />
              <div className="space-y-0.5">
                <p className="font-display font-bold text-sm text-[#11111F]">My Rewards</p>
                <p className="text-xs text-slate-600">
                  {localState.claimedCoupons.length > 0
                    ? `${localState.claimedCoupons.length} Active Coupons`
                    : 'View Coupons'}
                </p>
              </div>
            </button>
          </div>

          {/* Account Menu List */}
          <div className="rounded-2xl bg-white border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
            {accountRows.map((row) => {
              const Icon = row.icon;
              const isSelectedDesktop = row.id !== 'notifications' && desktopSection === row.id;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    if (row.id === 'notifications') {
                      setNotificationsOpen(true);
                    } else {
                      openSection(row.id);
                    }
                  }}
                  className={`w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors hover:bg-slate-50 ${
                    isSelectedDesktop ? 'lg:bg-[#FFF0F6]/50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-full bg-[#F2F3F5] text-[#11111F] flex items-center justify-center shrink-0">
                      <Icon className="w-[18px] h-[18px]" />
                    </span>
                    <span className="font-medium text-sm text-[#11111F] truncate">
                      {row.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {row.meta && (
                      <span className="text-xs font-semibold text-[#FF007A]">{row.meta}</span>
                    )}
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Help & Legal Section */}
        <section className="space-y-3 pt-2 border-t border-slate-200/80">
          <h2 className="font-display text-lg font-extrabold text-[#11111F]">Help &amp; Legal</h2>
          <div className="rounded-2xl bg-white border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
            {helpLegalRows.map((row) => {
              const Icon = row.icon;
              const isSelectedDesktop = desktopSection === row.id;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => openSection(row.id)}
                  className={`w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors hover:bg-slate-50 ${
                    isSelectedDesktop ? 'lg:bg-[#FFF0F6]/50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-full bg-[#F2F3F5] text-[#11111F] flex items-center justify-center shrink-0">
                      <Icon className="w-[18px] h-[18px]" />
                    </span>
                    <span className="font-medium text-sm text-[#11111F] truncate">
                      {row.label}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* Full-Width Sign Out / Sign In Action */}
        <div className="pt-1">
          {user ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="w-full h-12 rounded-full bg-[#1C1C22] hover:bg-[#11111F] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.99]"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full h-12 rounded-full shopon-gradient text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-[0.99]"
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google
            </button>
          )}
        </div>
      </div>

      {/* Desktop Right Inspector Panel (renders selected Account or Help & Legal section live beside the menu) */}
      <aside className="hidden lg:block lg:col-span-5 sticky top-24">
        <div className="rounded-3xl bg-white border border-slate-200/90 p-6 space-y-5 shadow-2xs">
          <div className="pb-3.5 border-b border-slate-100">
            <h2 className="font-display text-lg font-extrabold text-[#11111F]">
              {getSectionTitle(desktopSection)}
            </h2>
          </div>
          <AccountDetailContent
            section={desktopSection}
            localState={localState}
            updateLocalState={updateLocalState}
          />
        </div>
      </aside>

      {/* Mobile Bottom Sheet for Selected Account / Help & Legal Section */}
      <AccountMobileSheet
        section={mobileSheetSection}
        onClose={() => setMobileSheetSection(null)}
        localState={localState}
        updateLocalState={updateLocalState}
      />
    </div>
  );
}
