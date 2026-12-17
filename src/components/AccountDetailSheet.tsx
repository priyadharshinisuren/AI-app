import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  Gift,
  KeyRound,
  Lock,
  MapPin,
  Package,
  Save,
  ShieldCheck,
  Tag,
  Ticket,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useShopOn } from '../context/ShopOnContext';
import {
  fetchSupportTicketsApi,
  redeemGiftCardApi,
  submitSupportTicketApi,
} from '../lib/api';
import { SHOP_CATEGORIES, formatCurrency } from '../lib/validation';
import type { ShopCategory } from '../types/shopon';
import { SafeImage } from './SafeImage';

export type AccountSectionId =
  | 'profile'
  | 'referrals'
  | 'rewards'
  | 'account_health'
  | 'payments'
  | 'gift_cards'
  | 'addresses'
  | 'password'
  | 'passkey'
  | 'preferences'
  | 'contact'
  | 'reports'
  | 'tax_exemption'
  | 'privacy'
  | 'terms'
  | 'faq';

export interface AccountLocalState {
  referralEarned: number;
  referralClaimed: boolean;
  claimedCoupons: string[];
  redeemedGiftCards: string[];
  passkeyEnabled: boolean;
  defaultPayment: 'wallet' | 'card' | 'cod';
  preferences: {
    favoriteCategories: ShopCategory[];
    bidSounds: boolean;
    outbidAlerts: boolean;
    autoApplyWallet: boolean;
  };
  taxExemption: {
    businessName: string;
    state: string;
    certificateId: string;
    submittedAt?: string;
  } | null;
  tickets: { id: string; kind: 'support' | 'report'; subject: string; createdAt: string }[];
}

export const DEFAULT_ACCOUNT_LOCAL_STATE: AccountLocalState = {
  referralEarned: 0,
  referralClaimed: false,
  claimedCoupons: [],
  redeemedGiftCards: [],
  passkeyEnabled: false,
  defaultPayment: 'wallet',
  preferences: {
    favoriteCategories: ['Trading Cards', 'Sneakers'],
    bidSounds: true,
    outbidAlerts: true,
    autoApplyWallet: true,
  },
  taxExemption: null,
  tickets: [],
};

const REWARD_COUPONS = [
  {
    code: 'SHOPON10',
    title: '$10 Off Any Order $75+',
    subtitle: 'Valid on instant-buy marketplace & live wins',
  },
  {
    code: 'FREESHIP',
    title: 'Free Insured Shipping',
    subtitle: 'Applies to your next single or bundled order',
  },
  {
    code: 'FIRSTWIN15',
    title: '$15 Off First Live Auction Win',
    subtitle: 'Redeemable on any live show category',
  },
];

const FAQ_ITEMS = [
  {
    q: 'How does selling live on ShopOn work?',
    a: 'Tap Sell in the navigation bar, choose Go Live, enter your show title, opening lot, and starting bid, and launch immediately. Viewers can bid in real time and buy pinned items while watching.',
  },
  {
    q: 'How am I protected as a buyer?',
    a: 'Every live win and Buy It Now order is covered by ShopOn Buyer Protection. Items are shipped with tracking and verified against listing condition.',
  },
  {
    q: 'How do I use ShopOn Wallet and Gift Cards?',
    a: 'Your ShopOn Wallet holds deposits, referral credits, and redeemed gift cards. Select Wallet at checkout for one-tap payment or top up anytime from the Wallet drawer.',
  },
  {
    q: 'When are shipping charges free?',
    a: 'Orders of $75 or more automatically qualify for free insured tracked shipping.',
  },
  {
    q: 'How do I cancel an order?',
    a: 'Open View Profile inside Account to see your active orders. Any order still in Confirmed status can be cancelled with a single click.',
  },
];

interface AccountDetailContentProps {
  section: AccountSectionId;
  localState: AccountLocalState;
  updateLocalState: (updater: (prev: AccountLocalState) => AccountLocalState) => void;
  onClose?: () => void;
}

export function getSectionTitle(section: AccountSectionId): string {
  switch (section) {
    case 'profile':
      return 'Profile & Orders';
    case 'referrals':
      return 'Referrals & Credit';
    case 'rewards':
      return 'My Rewards';
    case 'account_health':
      return 'Account Health';
    case 'payments':
      return 'Payments & Shipping';
    case 'gift_cards':
      return 'Gift Cards';
    case 'addresses':
      return 'Addresses';
    case 'password':
      return 'Change Password';
    case 'passkey':
      return 'Passkey';
    case 'preferences':
      return 'Preferences';
    case 'contact':
      return 'Contact Us';
    case 'reports':
      return 'User Reports';
    case 'tax_exemption':
      return 'Sales Tax Exemption';
    case 'privacy':
      return 'Privacy Policy';
    case 'terms':
      return 'Terms & Conditions';
    case 'faq':
      return "FAQ's";
  }
}

export function AccountDetailContent({
  section,
  localState,
  updateLocalState,
}: AccountDetailContentProps) {
  const {
    user,
    profile,
    orders,
    signInWithGoogle,
    updateProfileInfo,
    cancelOrder,
    depositWalletFunds,
    refreshAccountData,
    setWalletOpen,
    setActiveTab,
    showToast,
  } = useShopOn();

  // Profile / Addresses form state
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [handle, setHandle] = useState(profile?.handle || '');
  const [shippingName, setShippingName] = useState(profile?.shippingName || '');
  const [shippingAddress, setShippingAddress] = useState(profile?.shippingAddress || '');
  const [shippingPhone, setShippingPhone] = useState(profile?.shippingPhone || '');
  const [saving, setSaving] = useState(false);

  // Gift card state
  const [giftCode, setGiftCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);

  // Contact / Report state
  const [supportTopic, setSupportTopic] = useState('Order or Shipping');
  const [supportMessage, setSupportMessage] = useState('');
  const [reportTarget, setReportTarget] = useState('');
  const [reportReason, setReportReason] = useState('Counterfeit or Authenticity Concern');
  const [reportDetails, setReportDetails] = useState('');

  // Tax exemption state
  const [bizName, setBizName] = useState(localState.taxExemption?.businessName || '');
  const [taxState, setTaxState] = useState(localState.taxExemption?.state || 'California');
  const [certId, setCertId] = useState(localState.taxExemption?.certificateId || '');

  // FAQ state
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setHandle(profile.handle || '');
      setShippingName(profile.shippingName || '');
      setShippingAddress(profile.shippingAddress || '');
      setShippingPhone(profile.shippingPhone || '');
    }
  }, [profile]);

  const copyText = (text: string, key: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    showToast(`Copied ${text}`);
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  const referralCode = `SHOPON-${(profile?.handle || 'MEMBER').toUpperCase().slice(0, 8)}`;

  const handleSaveProfileOrAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setSaving(true);
    try {
      await updateProfileInfo({
        displayName: displayName || profile?.displayName || 'ShopOn Member',
        handle: handle || profile?.handle || 'shopon_member',
        shippingName,
        shippingAddress,
        shippingPhone,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleClaimReferralBonus = async () => {
    if (!user) {
      showToast('Sign in with Google to claim your $15 referral credit.', 'info');
      return;
    }
    if (localState.referralClaimed) {
      showToast('Starter referral bonus already credited.', 'info');
      return;
    }
    await depositWalletFunds(15, 'Referral Credit Bonus');
    updateLocalState((prev) => ({
      ...prev,
      referralEarned: prev.referralEarned + 15,
      referralClaimed: true,
    }));
  };

  useEffect(() => {
    if (!user || (section !== 'contact' && section !== 'reports')) return;
    void fetchSupportTicketsApi()
      .then((res) => {
        updateLocalState((prev) => ({
          ...prev,
          tickets: res.tickets.map((t) => ({
            id: t.id,
            kind: t.kind === 'report' ? ('report' as const) : ('support' as const),
            subject: t.subject,
            createdAt: new Date(t.createdAtMs).toLocaleDateString(),
          })),
        }));
      })
      .catch(() => {
        // keep cached local tickets if offline
      });
  }, [user?.uid, section]);

  const handleRedeemGiftCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = giftCode.trim().toUpperCase();
    if (!code) return;
    if (!user) {
      showToast('Sign in with Google to redeem gift cards into your ShopOn Wallet.', 'info');
      return;
    }
    setRedeeming(true);
    try {
      const redeemed = await redeemGiftCardApi(code);
      await refreshAccountData();
      updateLocalState((prev) => ({
        ...prev,
        redeemedGiftCards: prev.redeemedGiftCards.includes(redeemed.code)
          ? prev.redeemedGiftCards
          : [...prev.redeemedGiftCards, redeemed.code],
      }));
      showToast(`Gift card ${redeemed.code} redeemed (+$${redeemed.value})`);
      setGiftCode('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to redeem gift card.', 'error');
    } finally {
      setRedeeming(false);
    }
  };

  const handleSubmitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessage.trim()) return;
    let ticketId = `SHP-${Math.floor(100000 + Math.random() * 900000)}`;
    if (user) {
      try {
        const res = await submitSupportTicketApi({
          kind: 'support',
          subject: supportTopic,
          details: supportMessage.trim(),
        });
        ticketId = res.ticket.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to submit support ticket.', 'error');
        return;
      }
    }
    updateLocalState((prev) => ({
      ...prev,
      tickets: [
        {
          id: ticketId,
          kind: 'support' as const,
          subject: supportTopic,
          createdAt: new Date().toLocaleDateString(),
        },
        ...prev.tickets,
      ].slice(0, 10),
    }));
    setSupportMessage('');
    showToast(`Support ticket #${ticketId} submitted`);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget.trim() || !reportDetails.trim()) return;
    const subject = `${reportReason}: ${reportTarget.trim()}`;
    let ticketId = `RPT-${Math.floor(100000 + Math.random() * 900000)}`;
    if (user) {
      try {
        const res = await submitSupportTicketApi({
          kind: 'report',
          subject,
          details: reportDetails.trim(),
        });
        ticketId = res.ticket.id;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to submit report.', 'error');
        return;
      }
    }
    updateLocalState((prev) => ({
      ...prev,
      tickets: [
        {
          id: ticketId,
          kind: 'report' as const,
          subject,
          createdAt: new Date().toLocaleDateString(),
        },
        ...prev.tickets,
      ].slice(0, 10),
    }));
    setReportTarget('');
    setReportDetails('');
    showToast(`Report #${ticketId} received by Trust & Safety`);
  };

  const handleSubmitTaxExemption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bizName.trim() || !certId.trim()) return;
    if (user) {
      try {
        await submitSupportTicketApi({
          kind: 'tax_exemption',
          subject: `${bizName.trim()} (${taxState})`,
          details: `Resale Certificate ID: ${certId.trim().toUpperCase()}`,
        });
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to submit tax exemption.', 'error');
        return;
      }
    }
    updateLocalState((prev) => ({
      ...prev,
      taxExemption: {
        businessName: bizName.trim(),
        state: taxState,
        certificateId: certId.trim().toUpperCase(),
        submittedAt: new Date().toLocaleDateString(),
      },
    }));
    showToast('Sales tax exemption certificate submitted');
  };

  const toggleFavCategory = (cat: ShopCategory) => {
    updateLocalState((prev) => {
      const exists = prev.preferences.favoriteCategories.includes(cat);
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          favoriteCategories: exists
            ? prev.preferences.favoriteCategories.filter((c) => c !== cat)
            : [...prev.preferences.favoriteCategories, cat],
        },
      };
    });
  };

  // --- Section Renderers ---
  if (section === 'profile') {
    return (
      <div className="space-y-6">
        {!user ? (
          <div className="rounded-2xl bg-[#F8F9FB] p-5 text-center space-y-3">
            <p className="text-sm text-slate-600">
              Sign in with Google to view your public profile, manage your handle, and track orders.
            </p>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="h-11 px-6 rounded-full shopon-gradient text-white text-sm font-semibold"
            >
              Sign in with Google
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={(e) => void handleSaveProfileOrAddress(e)} className="space-y-3.5">
              <h3 className="font-display font-bold text-sm text-[#11111F]">Public Profile</h3>
              <div className="space-y-1">
                <label htmlFor="prof-display" className="text-xs font-semibold text-slate-600">
                  Display Name
                </label>
                <input
                  id="prof-display"
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prof-handle" className="text-xs font-semibold text-slate-600">
                  ShopOn Handle
                </label>
                <input
                  id="prof-handle"
                  type="text"
                  required
                  minLength={2}
                  maxLength={32}
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-[#FF007A]"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full h-11 rounded-full bg-[#11111F] hover:bg-[#FF007A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm text-[#11111F] inline-flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#FF007A]" />
                  Your Orders ({orders.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('explore')}
                  className="text-xs font-semibold text-[#FF007A] hover:underline"
                >
                  Shop More
                </button>
              </div>
              {orders.length === 0 ? (
                <p className="text-sm text-slate-500">No orders placed yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                          <SafeImage
                            src={order.primaryImageUrl}
                            alt={order.summaryTitle}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-mono text-slate-500">
                            #{order.id.slice(-6).toUpperCase()} · {order.status.toUpperCase()}
                          </p>
                          <p className="text-sm font-semibold text-[#11111F] truncate">
                            {order.summaryTitle}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-sm font-bold text-[#11111F] tabular-nums">
                          {formatCurrency(order.totalAmount)}
                        </p>
                        {order.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => void cancelOrder(order.id)}
                            className="text-[11px] font-semibold text-red-600 hover:underline"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    );
  }

  if (section === 'referrals') {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl bg-[#11111F] text-white p-5 space-y-2">
          <span className="text-xs text-white/70">Total Referral Credit Earned</span>
          <p className="font-mono text-3xl font-bold tabular-nums text-emerald-400">
            {formatCurrency(localState.referralEarned)}
          </p>
          <p className="text-xs text-white/75">
            Share your invite code with friends. When they join ShopOn, you both earn $15 in live-auction credit.
          </p>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-600 block">Your Personal Invite Code</span>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-11 px-4 rounded-xl bg-[#F8F9FB] border border-slate-200 flex items-center font-mono text-sm font-bold text-[#11111F]">
              {referralCode}
            </div>
            <button
              type="button"
              onClick={() => copyText(referralCode, 'ref')}
              className="h-11 px-4 rounded-xl bg-[#11111F] hover:bg-[#FF007A] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              {copiedKey === 'ref' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedKey === 'ref' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleClaimReferralBonus()}
          disabled={localState.referralClaimed}
          className="w-full h-12 rounded-full shopon-gradient text-white font-display font-bold text-sm disabled:opacity-50"
        >
          {localState.referralClaimed
            ? 'Welcome Referral Bonus Claimed ($15)'
            : 'Claim $15 Welcome Referral Credit'}
        </button>
      </div>
    );
  }

  if (section === 'rewards') {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          Claim available ShopOn coupons and apply them during your next marketplace purchase or live break win.
        </p>
        <div className="space-y-3">
          {REWARD_COUPONS.map((coupon) => {
            const claimed = localState.claimedCoupons.includes(coupon.code);
            return (
              <div
                key={coupon.code}
                className="rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3 bg-white"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#FF007A]">
                    <Ticket className="w-3.5 h-3.5 shrink-0" />
                    <span>{coupon.code}</span>
                  </div>
                  <p className="font-display font-bold text-sm text-[#11111F]">{coupon.title}</p>
                  <p className="text-xs text-slate-500">{coupon.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!claimed) {
                      updateLocalState((prev) => ({
                        ...prev,
                        claimedCoupons: [...prev.claimedCoupons, coupon.code],
                      }));
                    }
                    copyText(coupon.code, coupon.code);
                  }}
                  className={`h-9 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    claimed
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-[#11111F] hover:bg-[#FF007A] text-white'
                  }`}
                >
                  {claimed ? 'Claimed · Copy' : 'Claim'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (section === 'account_health') {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200/80 p-4 flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-display font-bold text-sm text-emerald-950">
              Account Standing: Good
            </p>
            <p className="text-xs text-emerald-800 mt-0.5">
              Zero policy violations. You are eligible for live auction bidding and instant seller onboarding.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden text-sm">
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-600">Email Verification</span>
            <span className="font-semibold text-emerald-700">
              {user?.emailVerified ? 'Verified' : user ? 'Pending' : 'Sign in required'}
            </span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-600">Orders Placed</span>
            <span className="font-mono font-bold tabular-nums">{orders.length}</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-600">Bid Fulfillment Rate</span>
            <span className="font-mono font-bold tabular-nums">100%</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-600">Community Guidelines</span>
            <span className="font-semibold text-[#11111F]">Compliant</span>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'payments') {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl bg-[#11111F] text-white p-5 flex items-center justify-between gap-4">
          <div>
            <span className="text-xs text-white/70">ShopOn Wallet Balance</span>
            <p className="font-mono text-2xl font-bold tabular-nums mt-0.5">
              {profile ? formatCurrency(profile.walletBalance) : '$0'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWalletOpen(true)}
            className="h-10 px-4 rounded-full shopon-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Wallet className="w-4 h-4" />
            Manage Wallet
          </button>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-600 block">
            Default Checkout Method
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(['wallet', 'card', 'cod'] as const).map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => {
                  updateLocalState((prev) => ({ ...prev, defaultPayment: method }));
                  showToast(`Default payment set to ${method.toUpperCase()}`);
                }}
                className={`p-3 rounded-xl border text-center text-xs font-bold uppercase transition-colors ${
                  localState.defaultPayment === method
                    ? 'border-[#FF007A] bg-[#FFF0F6] text-[#FF007A]'
                    : 'border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <CreditCard className="w-4 h-4 mx-auto mb-1" />
                {method}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#F8F9FB] border border-slate-200/80 p-4 space-y-1 text-xs text-slate-600">
          <p className="font-semibold text-[#11111F]">Saved Shipping Destination</p>
          <p>{profile?.shippingAddress || 'No default shipping address saved yet.'}</p>
        </div>
      </div>
    );
  }

  if (section === 'gift_cards') {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl bg-gradient-to-br from-[#FF3B6B] to-[#FF007A] text-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-white/90">
            <Gift className="w-4 h-4" />
            <span>ShopOn Digital Gift Card</span>
          </div>
          <p className="font-display text-lg font-extrabold">
            Redeem straight to your ShopOn Wallet
          </p>
          <p className="text-xs text-white/85">
            Demo codes ready to test: <span className="font-mono font-bold">SHOPON25</span> ($25),{' '}
            <span className="font-mono font-bold">WIN50</span> ($50),{' '}
            <span className="font-mono font-bold">GRAIL100</span> ($100).
          </p>
        </div>

        <form onSubmit={(e) => void handleRedeemGiftCard(e)} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="gift-code" className="text-xs font-semibold text-slate-700">
              Enter Gift Card Code
            </label>
            <input
              id="gift-code"
              type="text"
              required
              value={giftCode}
              onChange={(e) => setGiftCode(e.target.value)}
              placeholder="e.g. SHOPON25"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-sm uppercase focus:outline-none focus:border-[#FF007A]"
            />
          </div>
          <button
            type="submit"
            disabled={redeeming}
            className="w-full h-11 rounded-full bg-[#11111F] hover:bg-[#FF007A] text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {redeeming ? 'Redeeming...' : 'Redeem Gift Card'}
          </button>
        </form>

        {localState.redeemedGiftCards.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-600 block">Redeemed Codes</span>
            <div className="flex flex-wrap gap-2">
              {localState.redeemedGiftCards.map((c) => (
                <span
                  key={c}
                  className="text-xs font-mono font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg"
                >
                  {c} · Credited
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (section === 'addresses') {
    return (
      <form onSubmit={(e) => void handleSaveProfileOrAddress(e)} className="space-y-4">
        <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-[#F8F9FB] p-3.5 rounded-xl">
          <MapPin className="w-4 h-4 text-[#FF007A] shrink-0 mt-0.5" />
          <span>Your default delivery address pre-fills checkout for both marketplace orders and live auction wins.</span>
        </div>

        <div className="space-y-1">
          <label htmlFor="addr-name" className="text-xs font-semibold text-slate-700">
            Recipient Full Name
          </label>
          <input
            id="addr-name"
            type="text"
            required
            maxLength={100}
            value={shippingName}
            onChange={(e) => setShippingName(e.target.value)}
            placeholder="Alex Rivera"
            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="addr-street" className="text-xs font-semibold text-slate-700">
            Street Address, City &amp; Postal Code
          </label>
          <input
            id="addr-street"
            type="text"
            required
            maxLength={240}
            value={shippingAddress}
            onChange={(e) => setShippingAddress(e.target.value)}
            placeholder="742 Market St, Apt 4B, San Francisco, CA 94103"
            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="addr-phone" className="text-xs font-semibold text-slate-700">
            Delivery Phone Number
          </label>
          <input
            id="addr-phone"
            type="tel"
            required
            maxLength={32}
            value={shippingPhone}
            onChange={(e) => setShippingPhone(e.target.value)}
            placeholder="+1 (415) 555-0192"
            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full h-11 rounded-full shopon-gradient text-white text-sm font-semibold disabled:opacity-50"
        >
          {user ? (saving ? 'Saving Address...' : 'Save Default Address') : 'Sign in with Google to Save'}
        </button>
      </form>
    );
  }

  if (section === 'password') {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#F8F9FB] border border-slate-200 p-4 flex items-start gap-3">
          <Lock className="w-5 h-5 text-[#11111F] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-display font-bold text-sm text-[#11111F]">
              Managed by Google Sign-In
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your ShopOn account authenticates securely through Google OAuth ({user?.email || 'Not signed in'}). No separate ShopOn password is stored on our servers.
            </p>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4 space-y-2 text-xs text-slate-600">
          <p className="font-semibold text-[#11111F]">Security Check</p>
          <p>
            To update your Google password or enable 2-Step Verification, visit your Google Account security settings.
          </p>
        </div>
      </div>
    );
  }

  if (section === 'passkey') {
    const supportsWebAuthn = typeof window !== 'undefined' && 'PublicKeyCredential' in window;
    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#F8F9FB] border border-slate-200 p-4 flex items-start gap-3">
          <KeyRound className="w-5 h-5 text-[#FF007A] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-display font-bold text-sm text-[#11111F]">
              Device Passkey Protection
            </p>
            <p className="text-xs text-slate-600">
              Use Face ID, Touch ID, or your hardware security key for faster high-value bid confirmation.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#11111F]">
              {localState.passkeyEnabled ? 'Passkey Active on This Device' : 'Passkey Not Enabled'}
            </p>
            <p className="text-xs text-slate-500">
              {supportsWebAuthn ? 'WebAuthn supported by this browser' : 'Standard browser sign-in active'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !localState.passkeyEnabled;
              updateLocalState((prev) => ({ ...prev, passkeyEnabled: next }));
              showToast(next ? 'Device passkey enabled for ShopOn' : 'Device passkey disabled', 'info');
            }}
            className={`h-10 px-4 rounded-full text-xs font-semibold whitespace-nowrap ${
              localState.passkeyEnabled
                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                : 'shopon-gradient text-white'
            }`}
          >
            {localState.passkeyEnabled ? 'Disable' : 'Enable Passkey'}
          </button>
        </div>
      </div>
    );
  }

  if (section === 'preferences') {
    const { preferences } = localState;
    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-700 block">
            Followed Categories (Personalizes &ldquo;For You&rdquo;)
          </span>
          <div className="flex flex-wrap gap-2">
            {SHOP_CATEGORIES.map((cat) => {
              const selected = preferences.favoriteCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleFavCategory(cat)}
                  className={`h-9 px-3.5 rounded-full text-xs font-semibold transition-colors ${
                    selected
                      ? 'bg-[#11111F] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          {[
            {
              key: 'bidSounds' as const,
              label: 'Live Auction Bid Chimes',
              desc: 'Play subtle audio cue on countdown and new bids',
            },
            {
              key: 'outbidAlerts' as const,
              label: 'Instant Outbid Alerts',
              desc: 'Notify immediately when someone outbids you live',
            },
            {
              key: 'autoApplyWallet' as const,
              label: 'Prefer ShopOn Wallet at Checkout',
              desc: 'Automatically preselect wallet balance when sufficient',
            },
          ].map((item) => {
            const on = preferences[item.key];
            return (
              <div key={item.key} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#11111F]">{item.label}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() =>
                    updateLocalState((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, [item.key]: !on },
                    }))
                  }
                  className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
                    on ? 'bg-[#FF007A]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`block w-6 h-6 rounded-full bg-white shadow-xs transition-transform ${
                      on ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (section === 'contact') {
    const supportTickets = localState.tickets.filter((t) => t.kind === 'support');
    return (
      <div className="space-y-5">
        <form onSubmit={handleSubmitContact} className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="contact-topic" className="text-xs font-semibold text-slate-700">
              Topic
            </label>
            <select
              id="contact-topic"
              value={supportTopic}
              onChange={(e) => setSupportTopic(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-[#FF007A]"
            >
              <option value="Order or Shipping">Order or Shipping</option>
              <option value="Live Auction Support">Live Auction Support</option>
              <option value="Seller Onboarding">Seller Onboarding</option>
              <option value="Wallet & Payments">Wallet &amp; Payments</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="contact-msg" className="text-xs font-semibold text-slate-700">
              How can we help?
            </label>
            <textarea
              id="contact-msg"
              required
              rows={4}
              maxLength={500}
              value={supportMessage}
              onChange={(e) => setSupportMessage(e.target.value)}
              placeholder="Include your order number or live show handle for faster assistance..."
              className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
            />
          </div>
          <button
            type="submit"
            className="w-full h-11 rounded-full shopon-gradient text-white text-sm font-semibold"
          >
            Send Message to Support
          </button>
        </form>

        {supportTickets.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <span className="text-xs font-semibold text-slate-600 block">Recent Support Tickets</span>
            {supportTickets.map((t) => (
              <div key={t.id} className="rounded-xl bg-[#F8F9FB] p-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#11111F]">
                  #{t.id} · {t.subject}
                </span>
                <span className="text-slate-500">{t.createdAt}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (section === 'reports') {
    const reports = localState.tickets.filter((t) => t.kind === 'report');
    return (
      <div className="space-y-5">
        <form onSubmit={handleSubmitReport} className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="report-target" className="text-xs font-semibold text-slate-700">
              Seller Handle or Order ID
            </label>
            <input
              id="report-target"
              type="text"
              required
              value={reportTarget}
              onChange={(e) => setReportTarget(e.target.value)}
              placeholder="e.g. @handle or #ORD123"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="report-reason" className="text-xs font-semibold text-slate-700">
              Reason
            </label>
            <select
              id="report-reason"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-[#FF007A]"
            >
              <option value="Counterfeit or Authenticity Concern">Counterfeit or Authenticity Concern</option>
              <option value="Harassment or Chat Conduct">Harassment or Chat Conduct</option>
              <option value="Item Not As Described">Item Not As Described</option>
              <option value="Suspicious Bidding Activity">Suspicious Bidding Activity</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="report-details" className="text-xs font-semibold text-slate-700">
              Details
            </label>
            <textarea
              id="report-details"
              required
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Describe what happened so our Trust & Safety team can investigate..."
              className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
            />
          </div>
          <button
            type="submit"
            className="w-full h-11 rounded-full bg-[#11111F] hover:bg-[#FF007A] text-white text-sm font-semibold transition-colors"
          >
            Submit User Report
          </button>
        </form>

        {reports.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <span className="text-xs font-semibold text-slate-600 block">Submitted Reports</span>
            {reports.map((r) => (
              <div key={r.id} className="rounded-xl bg-[#F8F9FB] p-3 text-xs space-y-0.5">
                <p className="font-semibold text-[#11111F]">#{r.id}</p>
                <p className="text-slate-600">{r.subject}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (section === 'tax_exemption') {
    return (
      <div className="space-y-4">
        {localState.taxExemption && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-900 space-y-0.5">
              <p className="font-bold">Resale Certificate On File</p>
              <p>
                {localState.taxExemption.businessName} · {localState.taxExemption.state} ·{' '}
                <span className="font-mono">{localState.taxExemption.certificateId}</span>
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmitTaxExemption} className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="tax-biz" className="text-xs font-semibold text-slate-700">
              Legal Business Name
            </label>
            <input
              id="tax-biz"
              type="text"
              required
              value={bizName}
              onChange={(e) => setBizName(e.target.value)}
              placeholder="e.g. CardVault Collectibles LLC"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="tax-state" className="text-xs font-semibold text-slate-700">
              Issuing State / Jurisdiction
            </label>
            <input
              id="tax-state"
              type="text"
              required
              value={taxState}
              onChange={(e) => setTaxState(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="tax-cert" className="text-xs font-semibold text-slate-700">
              Resale Certificate / Permit ID
            </label>
            <input
              id="tax-cert"
              type="text"
              required
              value={certId}
              onChange={(e) => setCertId(e.target.value)}
              placeholder="e.g. SR-AB-10293847"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:border-[#FF007A]"
            />
          </div>
          <button
            type="submit"
            className="w-full h-11 rounded-full bg-[#11111F] hover:bg-[#FF007A] text-white text-sm font-semibold transition-colors"
          >
            Submit Tax Exemption Request
          </button>
        </form>
      </div>
    );
  }

  if (section === 'privacy') {
    return (
      <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
        <p className="font-display font-bold text-[#11111F]">ShopOn Privacy Policy</p>
        <p>
          ShopOn isolates private account records—including email address, shipping addresses, phone numbers, and wallet balances—strictly to the signed-in account owner.
        </p>
        <p>
          Only your chosen display name, @handle, public listings, and live stream chat/bids are visible to other ShopOn community members.
        </p>
        <p>
          You can update your handle, edit shipping defaults, or request support anytime from the Account menu.
        </p>
      </div>
    );
  }

  if (section === 'terms') {
    return (
      <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
        <p className="font-display font-bold text-[#11111F]">ShopOn Terms &amp; Conditions</p>
        <p>
          All bids placed inside live ShopOn auctions are binding commitments to purchase when the lot timer closes or the host awards the lot.
        </p>
        <p>
          Sellers must accurately represent item condition (Mint, New, or Pre-Owned) and ship authenticated items promptly with tracking.
        </p>
        <p>
          Counterfeit items, shill bidding, or abusive chat conduct result in immediate account restriction under ShopOn Trust &amp; Safety policies.
        </p>
      </div>
    );
  }

  // FAQ's
  return (
    <div className="space-y-2.5">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openFaq === idx;
        return (
          <div key={item.q} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenFaq(isOpen ? null : idx)}
              className="w-full p-4 text-left flex items-center justify-between gap-3"
            >
              <span className="font-display font-semibold text-sm text-[#11111F]">{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-4 pb-4 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface AccountMobileSheetProps {
  section: AccountSectionId | null;
  onClose: () => void;
  localState: AccountLocalState;
  updateLocalState: (updater: (prev: AccountLocalState) => AccountLocalState) => void;
}

export function AccountMobileSheet({
  section,
  onClose,
  localState,
  updateLocalState,
}: AccountMobileSheetProps) {
  if (!section) return null;

  return (
    <div
      className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end"
      role="dialog"
      aria-modal="true"
      aria-label={getSectionTitle(section)}
    >
      <div className="w-full max-h-[88vh] bg-white rounded-t-3xl flex flex-col shadow-2xl">
        <div className="pt-2.5 pb-1 flex justify-center">
          <span className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>
        <div className="px-5 h-12 border-b border-slate-200 flex items-center justify-between shrink-0">
          <h2 className="font-display font-bold text-base text-[#11111F]">
            {getSectionTitle(section)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="min-w-[40px] min-h-[40px] rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          <AccountDetailContent
            section={section}
            localState={localState}
            updateLocalState={updateLocalState}
            onClose={onClose}
          />
        </div>
      </div>
    </div>
  );
}

export { Tag, UserCheck };
