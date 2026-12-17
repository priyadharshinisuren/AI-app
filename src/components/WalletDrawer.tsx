import { ArrowDownLeft, ArrowUpRight, Plus, Wallet, X } from 'lucide-react';
import { useShopOn } from '../context/ShopOnContext';
import { formatCurrency } from '../lib/validation';

export function WalletDrawer() {
  const {
    walletOpen,
    setWalletOpen,
    user,
    profile,
    transactions,
    depositWalletFunds,
    signInWithGoogle,
  } = useShopOn();

  if (!walletOpen) return null;

  const presets = [50, 150, 500];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end md:items-stretch md:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="ShopOn Wallet"
    >
      <div className="w-full md:max-w-md max-h-[88vh] md:max-h-full bg-white rounded-t-3xl md:rounded-none flex flex-col shadow-2xl">
        <div className="px-5 h-14 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#FF007A]" />
            <h2 className="font-display font-bold text-base text-[#11111F]">ShopOn Wallet</h2>
          </div>
          <button
            type="button"
            onClick={() => setWalletOpen(false)}
            aria-label="Close wallet"
            className="min-w-[40px] min-h-[40px] rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {!user ? (
            <div className="rounded-2xl bg-[#F8F9FB] p-6 text-center space-y-4">
              <p className="font-display font-bold text-base text-[#11111F]">
                Claim $250 Starter Wallet Credit
              </p>
              <p className="text-sm text-slate-600">
                Sign in with Google to use ShopOn Wallet for one-tap live auction bidding and instant checkout.
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full h-11 rounded-full shopon-gradient text-white text-sm font-semibold"
              >
                Sign in with Google
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-2xl bg-[#11111F] text-white p-5 space-y-4">
                <div>
                  <span className="text-xs text-white/70">Available Balance</span>
                  <p className="font-mono text-3xl font-bold tabular-nums mt-1">
                    {formatCurrency(profile?.walletBalance ?? 0)}
                  </p>
                </div>

                <div className="space-y-2">
                  <span className="text-xs text-white/70 block">Quick Top-Up</span>
                  <div className="grid grid-cols-3 gap-2">
                    {presets.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => void depositWalletFunds(amt)}
                        className="h-10 rounded-xl bg-white/12 hover:bg-[#FF007A] text-white font-mono text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        ${amt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-display font-bold text-sm text-[#11111F]">
                  Recent Activity
                </h3>
                {transactions.length === 0 ? (
                  <p className="text-sm text-slate-500">No wallet transactions yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl bg-white overflow-hidden">
                    {transactions.map((tx) => {
                      const isCredit = tx.amount >= 0;
                      return (
                        <div key={tx.id} className="p-3.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                                isCredit
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {isCredit ? (
                                <ArrowDownLeft className="w-4 h-4" />
                              ) : (
                                <ArrowUpRight className="w-4 h-4" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#11111F] truncate">
                                {tx.description}
                              </p>
                              <p className="text-xs text-slate-500">
                                {new Date(tx.createdAtMs).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                              isCredit ? 'text-emerald-600' : 'text-[#11111F]'
                            }`}
                          >
                            {isCredit ? '+' : ''}
                            {formatCurrency(tx.amount)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
