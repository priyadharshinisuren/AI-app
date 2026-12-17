import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import { useShopOn } from '../context/ShopOnContext';
import { validateCouponApi, type CouponValidationResult } from '../lib/api';
import { formatCurrency } from '../lib/validation';
import type { Order } from '../types/shopon';
import { SafeImage } from './SafeImage';

export function CartView() {
  const {
    user,
    profile,
    cart,
    updateCartQty,
    removeFromCart,
    placeOrder,
    setActiveTab,
    signInWithGoogle,
    setWalletOpen,
  } = useShopOn();

  const [buyerName, setBuyerName] = useState(profile?.shippingName || profile?.displayName || '');
  const [shippingAddress, setShippingAddress] = useState(profile?.shippingAddress || '');
  const [shippingPhone, setShippingPhone] = useState(profile?.shippingPhone || '');
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'card' | 'cod'>('wallet');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(null);
  const [couponError, setCouponError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (profile) {
      if (!buyerName) setBuyerName(profile.shippingName || profile.displayName || '');
      if (!shippingAddress && profile.shippingAddress) setShippingAddress(profile.shippingAddress);
      if (!shippingPhone && profile.shippingPhone) setShippingPhone(profile.shippingPhone);
    }
  }, [profile]);

  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const baseShipping = subtotal >= 75 || subtotal === 0 ? 0 : 7.5;
  const discount = appliedCoupon ? Math.min(appliedCoupon.discount, subtotal) : 0;
  const shipping = appliedCoupon ? appliedCoupon.shipping : baseShipping;
  const total = Math.max(0, Math.round((subtotal - discount + shipping) * 100) / 100);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponError('');
    try {
      const res = await validateCouponApi(code, subtotal);
      setAppliedCoupon(res);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon code.');
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (placing) return;
    setPlacing(true);
    try {
      const order = await placeOrder({
        buyerName,
        shippingAddress,
        shippingPhone,
        paymentMethod,
        couponCode: appliedCoupon?.code,
      });
      if (order) {
        setConfirmedOrder(order);
        setAppliedCoupon(null);
        setCouponInput('');
      }
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-xl mx-auto py-4">
        <div className="rounded-3xl bg-white border border-slate-200 p-6 md:p-8 space-y-5 text-center">
          <div className="mx-auto w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-emerald-700">
              Order #{confirmedOrder.id.slice(-6).toUpperCase()} Confirmed — Preparing Shipment
            </p>
            <h1 className="font-display text-2xl font-extrabold text-[#11111F]">
              Thanks for shopping on ShopOn
            </h1>
            <p className="text-sm text-slate-600">
              Your order summary is saved in your Account order history.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F9FB] p-4 text-left space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Items</span>
              <span className="font-medium text-[#11111F] text-right">{confirmedOrder.summaryTitle}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Ship To</span>
              <span className="font-medium text-[#11111F] text-right">
                {confirmedOrder.buyerName}, {confirmedOrder.shippingAddress}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Payment</span>
              <span className="font-medium text-[#11111F] uppercase">{confirmedOrder.paymentMethod}</span>
            </div>
            <div className="flex justify-between gap-4 pt-2 border-t border-slate-200">
              <span className="font-semibold text-[#11111F]">Total Paid</span>
              <span className="font-mono font-bold text-[#11111F] tabular-nums">
                {formatCurrency(confirmedOrder.totalAmount)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                setActiveTab('account');
              }}
              className="h-12 rounded-full border border-slate-300 hover:border-[#11111F] text-sm font-semibold text-[#11111F]"
            >
              Track in Account
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                setActiveTab('explore');
              }}
              className="h-12 rounded-full shopon-gradient text-white text-sm font-semibold"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Cart Header (matches ShopOn mobile Cart screenshot) */}
      <div className="flex items-center gap-2.5">
        <ShoppingCart className="w-6 h-6 text-[#FF007A]" strokeWidth={2} />
        <h1 className="font-display text-xl md:text-2xl font-extrabold text-[#11111F] tabular-nums">
          Cart ({itemCount})
        </h1>
      </div>

      {/* Empty State (matches ShopOn mobile Cart screenshot) */}
      {cart.length === 0 ? (
        <div className="max-w-2xl rounded-2xl bg-white border border-slate-200/90 p-5 md:p-7 space-y-5 shadow-2xs">
          <p className="text-[15px] text-slate-600">
            Your SHOPON cart is empty.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('explore')}
            className="w-full h-12 rounded-full shopon-gradient text-white font-display font-bold text-sm shadow-md shadow-[#FF007A]/20 transition-transform active:scale-[0.99]"
          >
            Browse Marketplace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Itemized Cart List */}
          <div className="lg:col-span-7 space-y-3">
            {cart.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200/90 p-4 flex items-center gap-4"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display font-semibold text-sm md:text-[15px] text-[#11111F] line-clamp-2">
                      {item.title}
                    </h2>
                    <button
                      type="button"
                      onClick={() => void removeFromCart(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="min-w-[36px] min-h-[36px] -mt-1 -mr-1 rounded-full hover:bg-red-50 text-slate-400 hover:text-red-600 flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">
                    {item.category} · @{item.sellerHandle}
                  </p>
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="font-mono text-base font-bold text-[#11111F] tabular-nums">
                      {formatCurrency(item.price * item.quantity)}
                    </span>

                    <div className="inline-flex items-center rounded-full border border-slate-200 bg-[#F8F9FB]">
                      <button
                        type="button"
                        onClick={() => void updateCartQty(item.id, -1)}
                        aria-label="Decrease quantity"
                        className="w-9 h-9 flex items-center justify-center text-slate-700 hover:text-[#FF007A]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono text-xs font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => void updateCartQty(item.id, 1)}
                        aria-label="Increase quantity"
                        className="w-9 h-9 flex items-center justify-center text-slate-700 hover:text-[#FF007A]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Checkout Panel */}
          <form
            onSubmit={(e) => void handleCheckout(e)}
            className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 p-5 md:p-6 space-y-5"
          >
            <h2 className="font-display text-lg font-bold text-[#11111F]">Order Summary</h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({itemCount} items)</span>
                <span className="font-mono font-semibold text-[#11111F] tabular-nums">
                  {formatCurrency(subtotal)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span className="font-mono tabular-nums">-{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Tracked Shipping</span>
                <span className="font-mono font-semibold text-[#11111F] tabular-nums">
                  {shipping === 0 ? 'Free' : formatCurrency(shipping)}
                </span>
              </div>
              <div className="pt-1.5 space-y-1.5">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code (SHOPON10, FREESHIP)"
                    className="flex-1 h-9 px-3 rounded-xl border border-slate-200 text-xs font-mono uppercase focus:outline-none focus:border-[#FF007A]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleApplyCoupon()}
                    className="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#11111F] whitespace-nowrap"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-xs text-red-600">{couponError}</p>}
                {appliedCoupon && (
                  <p className="text-xs text-emerald-700 font-medium">
                    Applied {appliedCoupon.code}: {appliedCoupon.label}
                  </p>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Free insured shipping on orders $75 and up.
              </p>
              <div className="flex justify-between pt-2.5 border-t border-slate-200 text-base font-bold text-[#11111F]">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatCurrency(total)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 block">Payment Method</span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('wallet')}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    paymentMethod === 'wallet'
                      ? 'border-[#FF007A] bg-[#FFF0F6]/70'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Wallet className="w-4 h-4 text-[#FF007A] mb-1" />
                  <span className="block text-xs font-bold text-[#11111F]">Wallet</span>
                  <span className="block text-[11px] font-mono text-slate-500 tabular-nums">
                    {profile ? formatCurrency(profile.walletBalance) : 'Sign in'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    paymentMethod === 'card'
                      ? 'border-[#FF007A] bg-[#FFF0F6]/70'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-[#11111F] mb-1" />
                  <span className="block text-xs font-bold text-[#11111F]">Card</span>
                  <span className="block text-[11px] text-slate-500">Instant</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-[#FF007A] bg-[#FFF0F6]/70'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Truck className="w-4 h-4 text-[#11111F] mb-1" />
                  <span className="block text-xs font-bold text-[#11111F]">COD</span>
                  <span className="block text-[11px] text-slate-500">On delivery</span>
                </button>
              </div>
              {paymentMethod === 'wallet' && profile && profile.walletBalance < total && (
                <div className="flex items-center justify-between text-xs text-red-600 pt-1">
                  <span>Wallet balance is below order total.</span>
                  <button
                    type="button"
                    onClick={() => setWalletOpen(true)}
                    className="font-semibold underline"
                  >
                    Top up
                  </button>
                </div>
              )}
            </div>

            {/* Shipping Verification Form */}
            <div className="space-y-3 pt-1">
              <div className="space-y-1">
                <label htmlFor="ship-name" className="text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  id="ship-name"
                  type="text"
                  required
                  maxLength={100}
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ship-address" className="text-xs font-semibold text-slate-700">
                  Delivery Address &amp; Postal Code
                </label>
                <input
                  id="ship-address"
                  type="text"
                  required
                  minLength={4}
                  maxLength={240}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="742 Market St, Apt 4B, San Francisco, CA 94103"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ship-phone" className="text-xs font-semibold text-slate-700">
                  Phone Number
                </label>
                <input
                  id="ship-phone"
                  type="tel"
                  required
                  minLength={4}
                  maxLength={32}
                  value={shippingPhone}
                  onChange={(e) => setShippingPhone(e.target.value)}
                  placeholder="+1 (415) 555-0192"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
                />
              </div>
            </div>

            {user ? (
              <button
                type="submit"
                disabled={placing}
                className="w-full h-12 rounded-full shopon-gradient text-white font-display font-bold text-sm shadow-md shadow-[#FF007A]/20 transition-transform active:scale-[0.99] disabled:opacity-50"
              >
                {placing ? 'Placing Order...' : `Place Order · ${formatCurrency(total)}`}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full h-12 rounded-full shopon-gradient text-white font-display font-bold text-sm shadow-md shadow-[#FF007A]/20"
              >
                Sign in with Google to Checkout
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
