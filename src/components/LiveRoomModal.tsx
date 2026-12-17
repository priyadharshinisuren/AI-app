import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Gavel,
  MessageCircle,
  Play,
  Send,
  ShoppingBag,
  Sparkles,
  StopCircle,
  Trophy,
  X,
} from 'lucide-react';
import { useShopOn } from '../context/ShopOnContext';
import { formatCurrency } from '../lib/validation';
import { SafeImage } from './SafeImage';

export function LiveRoomModal() {
  const {
    user,
    activeStreamId,
    setActiveStreamId,
    streams,
    listings,
    localStreamMessages,
    placeBid,
    sendStreamMessage,
    addToCart,
    endLiveStream,
    advanceStreamLot,
    awardStreamLot,
  } = useShopOn();

  const stream = useMemo(
    () => streams.find((s) => s.id === activeStreamId) || null,
    [streams, activeStreamId],
  );

  const [chatText, setChatText] = useState('');
  const [customBid, setCustomBid] = useState('');
  const [panelTab, setPanelTab] = useState<'chat' | 'shop'>('chat');
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [nextLotTitle, setNextLotTitle] = useState('');
  const [nextLotBid, setNextLotBid] = useState('10');
  const [showHostNextForm, setShowHostNextForm] = useState(false);
  const [submittingBid, setSubmittingBid] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Sync countdown clock from server-authoritative lotEndsAtMs
  useEffect(() => {
    if (!stream || stream.status !== 'live') return;
    const computeRemaining = () => {
      if (stream.lotEndsAtMs) {
        return Math.max(0, Math.ceil((stream.lotEndsAtMs - Date.now()) / 1000));
      }
      return 45;
    };
    setSecondsLeft(computeRemaining());
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (stream.lotEndsAtMs) {
          return Math.max(0, Math.ceil((stream.lotEndsAtMs - Date.now()) / 1000));
        }
        return prev > 0 ? prev - 1 : 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stream?.id, stream?.status, stream?.lotEndsAtMs, stream?.bidCount]);

  const messages = useMemo(() => {
    if (!stream) return [];
    return localStreamMessages[stream.id] || [];
  }, [stream, localStreamMessages]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const pinnedItems = useMemo(() => {
    if (!stream) return [];
    const byCategory = listings.filter(
      (l) => l.status === 'active' && (l.category === stream.category || l.sellerHandle === stream.hostHandle),
    );
    return (byCategory.length > 0 ? byCategory : listings).slice(0, 4);
  }, [stream, listings]);

  if (!stream) return null;

  const isHost = Boolean(user && user.uid === stream.hostId);
  const quickIncrements = [5, 10, 25];

  const handleQuickBid = async (increment: number) => {
    if (submittingBid) return;
    setSubmittingBid(true);
    try {
      await placeBid(stream, stream.currentBid + increment);
    } finally {
      setSubmittingBid(false);
    }
  };

  const handleCustomBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(customBid);
    if (!Number.isFinite(num) || num <= stream.currentBid) return;
    setSubmittingBid(true);
    try {
      const ok = await placeBid(stream, num);
      if (ok) setCustomBid('');
    } finally {
      setSubmittingBid(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const msg = chatText;
    setChatText('');
    await sendStreamMessage(stream, msg, 'chat');
  };

  const handleNextLot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nextLotTitle.trim()) return;
    await advanceStreamLot(stream.id, nextLotTitle, Number(nextLotBid) || 5);
    setNextLotTitle('');
    setShowHostNextForm(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end md:items-center justify-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={stream.title}
    >
      <div className="w-full max-w-5xl h-[94vh] md:h-[84vh] bg-white rounded-t-3xl md:rounded-3xl overflow-hidden flex flex-col shadow-2xl">
        {/* Room Top Header */}
        <div className="px-4 md:px-6 h-14 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[#FF0066] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
              {stream.hostHandle.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-display font-bold text-[#11111F]">
                <span className="truncate">@{stream.hostHandle}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-xs font-semibold text-[#FF007A] whitespace-nowrap">{stream.category}</span>
              </div>
              <p className="text-xs text-slate-500 truncate">{stream.title}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF0066] text-white text-xs font-bold tabular-nums">
              <Play className="w-3 h-3 fill-white" />
              Live · {stream.viewerCount}
            </span>
            <button
              type="button"
              onClick={() => setActiveStreamId(null)}
              aria-label="Close live room"
              className="min-w-[40px] min-h-[40px] rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Responsive Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left: Video Stage & Bidding Deck */}
          <div className="md:col-span-7 flex flex-col bg-[#0F101B] text-white min-h-0">
            <div className="relative flex-1 min-h-[210px] overflow-hidden">
              <SafeImage
                src={stream.coverImage}
                alt={stream.lotTitle}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F101B] via-[#0F101B]/30 to-transparent" />

              {/* Auction Countdown & Active Lot */}
              <div className="absolute bottom-4 left-4 right-4 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white/90">
                    <Gavel className="w-3.5 h-3.5 text-[#FF3B8B]" />
                    Active Auction Lot
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-mono font-semibold tabular-nums px-2.5 py-0.5 rounded-full ${
                      secondsLeft <= 10 ? 'bg-red-600 text-white' : 'bg-black/60 text-white'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    00:{String(secondsLeft).padStart(2, '0')}
                  </span>
                </div>

                <h3 className="font-display text-base md:text-lg font-bold leading-snug">
                  {stream.lotTitle}
                </h3>

                <div className="flex items-baseline justify-between gap-4 pt-1">
                  <div>
                    <span className="text-[11px] text-white/70 block">Current Highest Bid</span>
                    <span className="font-mono text-2xl md:text-3xl font-bold tabular-nums text-white">
                      {formatCurrency(stream.currentBid)}
                    </span>
                  </div>
                  <div className="text-right text-xs text-white/80">
                    <span className="block tabular-nums">{stream.bidCount} bids</span>
                    {stream.highestBidderHandle && (
                      <span className="text-[#FF7AB8] font-semibold">
                        Leading: @{stream.highestBidderHandle}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Bidding Controls or Host Controls */}
            <div className="p-4 bg-[#161726] border-t border-white/10 space-y-3 shrink-0">
              {isHost ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void awardStreamLot(stream)}
                      className="flex-1 min-w-[140px] h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Trophy className="w-4 h-4" />
                      Award to Winner
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowHostNextForm((v) => !v)}
                      className="h-11 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Sparkles className="w-4 h-4" />
                      Next Lot
                    </button>
                    <button
                      type="button"
                      onClick={() => void endLiveStream(stream.id)}
                      className="h-11 px-4 rounded-xl bg-red-600/90 hover:bg-red-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <StopCircle className="w-4 h-4" />
                      End Show
                    </button>
                  </div>

                  {showHostNextForm && (
                    <form onSubmit={(e) => void handleNextLot(e)} className="flex flex-wrap gap-2 pt-1">
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={nextLotTitle}
                        onChange={(e) => setNextLotTitle(e.target.value)}
                        placeholder="Next auction lot title..."
                        className="flex-1 min-w-[180px] h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#FF007A]"
                      />
                      <input
                        type="number"
                        min={1}
                        max={100000}
                        value={nextLotBid}
                        onChange={(e) => setNextLotBid(e.target.value)}
                        placeholder="Start $"
                        className="w-24 h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-sm font-mono text-white focus:outline-none focus:border-[#FF007A]"
                      />
                      <button
                        type="submit"
                        className="h-10 px-4 rounded-xl shopon-gradient text-white text-sm font-semibold"
                      >
                        Start Lot
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <>
                  {secondsLeft === 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        void addToCart({
                          id: `win_${stream.id}_${stream.bidCount}`,
                          sellerId: stream.hostId,
                          sellerHandle: stream.hostHandle,
                          title: `Live Win: ${stream.lotTitle}`,
                          category: stream.category,
                          condition: 'Mint',
                          price: stream.currentBid,
                          stock: 1,
                          imageUrl: stream.coverImage,
                          status: 'active',
                          visibility: 'public',
                        });
                        setSecondsLeft(45);
                      }}
                      className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Trophy className="w-4 h-4" />
                      Lot Closed · Add Winning Lot ({formatCurrency(stream.currentBid)}) to Cart
                    </button>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {quickIncrements.map((inc) => (
                        <button
                          key={inc}
                          type="button"
                          disabled={submittingBid}
                          onClick={() => void handleQuickBid(inc)}
                          className="h-11 rounded-xl shopon-gradient text-white font-display font-bold text-sm tabular-nums transition-transform active:scale-[0.97] disabled:opacity-60"
                        >
                          Bid {formatCurrency(stream.currentBid + inc)}
                        </button>
                      ))}
                    </div>
                  )}
                  <form onSubmit={(e) => void handleCustomBidSubmit(e)} className="flex items-center gap-2">
                    <input
                      type="number"
                      min={stream.currentBid + 1}
                      max={1000000}
                      step="1"
                      value={customBid}
                      onChange={(e) => setCustomBid(e.target.value)}
                      placeholder={`Custom bid (min $${stream.currentBid + 1})`}
                      className="flex-1 h-10 px-3.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white font-mono placeholder:text-white/50 focus:outline-none focus:border-[#FF007A]"
                    />
                    <button
                      type="submit"
                      disabled={submittingBid || !customBid}
                      className="h-10 px-4 rounded-xl bg-white text-[#11111F] hover:bg-slate-100 text-xs font-bold whitespace-nowrap disabled:opacity-50"
                    >
                      Place Bid
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>

          {/* Right: Live Chat & Pinned Live Drops */}
          <div className="md:col-span-5 flex flex-col bg-white border-t md:border-t-0 md:border-l border-slate-200 min-h-0">
            <div className="px-4 py-2.5 border-b border-slate-200 flex items-center gap-1 bg-slate-50 shrink-0">
              <button
                type="button"
                onClick={() => setPanelTab('chat')}
                className={`flex-1 h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  panelTab === 'chat'
                    ? 'bg-white text-[#11111F] shadow-xs'
                    : 'text-slate-600 hover:text-[#11111F]'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Live Chat ({messages.length})
              </button>
              <button
                type="button"
                onClick={() => setPanelTab('shop')}
                className={`flex-1 h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  panelTab === 'shop'
                    ? 'bg-white text-[#11111F] shadow-xs'
                    : 'text-slate-600 hover:text-[#11111F]'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Live Drops ({pinnedItems.length})
              </button>
            </div>

            {panelTab === 'chat' ? (
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-2.5 min-h-[160px]">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`text-sm leading-snug rounded-xl px-3 py-2 ${
                        msg.kind === 'bid'
                          ? 'bg-[#FFF0F6] text-[#11111F]'
                          : msg.kind === 'system'
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-white border border-slate-100 text-[#11111F]'
                      }`}
                    >
                      <span
                        className={`font-semibold mr-1.5 ${
                          msg.kind === 'bid' ? 'text-[#FF007A]' : 'text-[#11111F]'
                        }`}
                      >
                        @{msg.senderHandle}
                      </span>
                      <span className="text-slate-700">{msg.text}</span>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={(e) => void handleSendChat(e)}
                  className="p-3 border-t border-slate-200 flex items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    maxLength={280}
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="Say something to the room..."
                    className="flex-1 h-10 px-3.5 rounded-full bg-slate-100 text-sm text-[#11111F] placeholder:text-slate-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#FF007A]/25"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="w-10 h-10 rounded-full shopon-gradient text-white flex items-center justify-center shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {pinnedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-2.5 rounded-2xl border border-slate-200/80 bg-white"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-xs font-semibold text-[#11111F] line-clamp-2">
                        {item.title}
                      </p>
                      <p className="font-mono text-sm font-bold text-[#11111F] tabular-nums mt-0.5">
                        {formatCurrency(item.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void addToCart(item)}
                      className="h-9 px-3 rounded-full bg-[#11111F] hover:bg-[#FF007A] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
