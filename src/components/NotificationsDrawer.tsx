import { Bell, CheckCheck, X } from 'lucide-react';
import { useShopOn } from '../context/ShopOnContext';

export function NotificationsDrawer() {
  const {
    notificationsOpen,
    setNotificationsOpen,
    user,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    signInWithGoogle,
  } = useShopOn();

  if (!notificationsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end md:items-stretch md:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
    >
      <div className="w-full md:max-w-md max-h-[85vh] md:max-h-full bg-white rounded-t-3xl md:rounded-none flex flex-col shadow-2xl">
        <div className="px-5 h-14 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#FF007A]" />
            <h2 className="font-display font-bold text-base text-[#11111F]">
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {user && unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllNotificationsRead()}
                className="h-9 px-3 rounded-full text-xs font-semibold text-[#FF007A] hover:bg-[#FFF0F6] inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark read
              </button>
            )}
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              aria-label="Close notifications"
              className="min-w-[40px] min-h-[40px] rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {!user ? (
            <div className="rounded-2xl bg-[#F8F9FB] p-6 text-center space-y-4">
              <p className="text-sm text-slate-600">
                Sign in with Google to receive order confirmations, auction alerts, and seller updates.
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full h-11 rounded-full shopon-gradient text-white text-sm font-semibold"
              >
                Sign in with Google
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              You&apos;re all caught up!
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-4 space-y-1 ${
                  n.read
                    ? 'bg-white border-slate-200/80'
                    : 'bg-[#FFF0F6]/50 border-[#FF007A]/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display font-bold text-sm text-[#11111F]">{n.title}</p>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {new Date(n.createdAtMs).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{n.body}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
