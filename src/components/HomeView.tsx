import { ArrowRight, ChevronRight, Play, Radio, User as UserIcon } from 'lucide-react';
import { useMemo } from 'react';
import { useShopOn } from '../context/ShopOnContext';
import { BRAND_ASSETS, CATEGORY_TILES } from '../data/catalog';
import { formatCurrency } from '../lib/validation';
import { SafeImage } from './SafeImage';

export function HomeView() {
  const {
    streams,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setActiveStreamId,
    setActiveTab,
  } = useShopOn();

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredStreams = useMemo(() => {
    return streams.filter((s) => {
      const catMatch = selectedCategory === 'For You' || s.category === selectedCategory;
      const queryMatch =
        !normalizedQuery ||
        s.title.toLowerCase().includes(normalizedQuery) ||
        s.hostHandle.toLowerCase().includes(normalizedQuery) ||
        s.lotTitle.toLowerCase().includes(normalizedQuery) ||
        s.category.toLowerCase().includes(normalizedQuery);
      return s.status === 'live' && catMatch && queryMatch;
    });
  }, [streams, selectedCategory, normalizedQuery]);

  const totalViewers = useMemo(
    () => filteredStreams.reduce((sum, s) => sum + s.viewerCount, 0),
    [filteredStreams],
  );

  const leadStream = filteredStreams[0] || streams[0];

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Desktop Campaign Hero (Watch on ShopOn — Pure Live Commerce) */}
      <section className="hidden md:grid md:grid-cols-12 items-stretch rounded-3xl bg-white border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="md:col-span-5 p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wide text-[#FF007A]">
              Live Commerce · Every Show On Air Now
            </p>
            <h1 className="font-display text-3xl lg:text-4xl font-extrabold tracking-tight text-[#11111F] leading-[1.12] [text-wrap:balance]">
              Watch live drops, bid in real time, and win every break.
            </h1>
            <p className="text-sm lg:text-[15px] text-slate-600 leading-relaxed max-w-md">
              Join verified hosts streaming live auctions across trading cards, sneakers, audio, fashion, watches, and collectibles.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {leadStream && (
              <button
                type="button"
                onClick={() => setActiveStreamId(leadStream.id)}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full shopon-gradient text-white text-sm font-semibold whitespace-nowrap shrink-0 shadow-sm transition-transform active:scale-[0.98]"
              >
                <Play className="w-4 h-4 fill-white" />
                Join Top Live Show
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className="inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-full bg-slate-100 hover:bg-slate-200/80 text-[#11111F] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Explore All Live
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="md:col-span-7 bg-white flex items-center justify-center p-4 lg:p-6">
          <img
            src={BRAND_ASSETS.heroBanner}
            alt="Watch on ShopOn — Every Win Matters"
            referrerPolicy="no-referrer"
            className="w-full h-full max-h-[300px] object-contain"
          />
        </div>
      </section>

      {/* Category Tile Rail (matches ShopOn mobile Home screenshot) */}
      <section aria-label="Live categories">
        <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1 -mx-3.5 px-3.5 md:mx-0 md:px-0">
          {CATEGORY_TILES.map((cat) => {
            const isActive = selectedCategory === cat.id;
            const isForYou = cat.id === 'For You';
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`group shrink-0 w-[104px] md:w-[126px] rounded-2xl p-2.5 flex flex-col items-center justify-between gap-2.5 text-center transition-transform active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF007A] ${
                  isForYou && isActive
                    ? 'bg-[#FF0066] text-white ring-2 ring-[#FFD400]'
                    : isActive
                      ? 'bg-[#11111F] text-white ring-2 ring-[#FF007A]'
                      : `${cat.tintClass} text-[#11111F] hover:brightness-95 border border-slate-200/70`
                }`}
              >
                <span className="text-xs font-bold leading-tight line-clamp-2 min-h-[28px] flex items-center justify-center">
                  {cat.label}
                </span>
                {isForYou ? (
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      isActive ? 'bg-[#FEF3C7] text-[#11111F]' : 'bg-white text-[#FF007A]'
                    }`}
                  >
                    <UserIcon className="w-6 h-6" />
                  </div>
                ) : (
                  <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-white shadow-xs">
                    <SafeImage
                      src={cat.image || ''}
                      alt={cat.label}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Mobile Compact Brand Banner */}
      <section className="md:hidden rounded-2xl bg-white border border-slate-200/80 p-3 flex items-center gap-3">
        <img
          src={BRAND_ASSETS.heroBanner}
          alt="Watch on ShopOn — Every Win Matters"
          referrerPolicy="no-referrer"
          className="h-14 w-auto object-contain shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="font-display text-xs font-bold text-[#11111F] truncate">
            All Shows Live Now
          </p>
          <p className="text-[11px] text-slate-500 truncate tabular-nums">
            {totalViewers} watching live auctions
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('sell')}
          className="h-9 px-3.5 rounded-full shopon-gradient text-white text-xs font-semibold whitespace-nowrap shrink-0"
        >
          Go Live
        </button>
      </section>

      {/* 100% Live Now Feed */}
      <section aria-labelledby="live-now-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2.5">
            <h2 id="live-now-heading" className="font-display text-lg md:text-xl font-bold text-[#11111F]">
              Live Now
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {filteredStreams.length} live {filteredStreams.length === 1 ? 'room' : 'rooms'} · {totalViewers} watching
            </span>
          </div>
          <div className="flex items-center gap-3">
            {selectedCategory !== 'For You' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('For You')}
                className="text-xs font-semibold text-[#FF007A] hover:underline whitespace-nowrap"
              >
                All live categories
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('sell')}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#11111F] hover:text-[#FF007A] whitespace-nowrap"
            >
              <Radio className="w-3.5 h-3.5 text-[#FF007A]" />
              Host a Live Show
            </button>
          </div>
        </div>

        {filteredStreams.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200/80 p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              No live rooms match &ldquo;{searchQuery || selectedCategory}&rdquo; right now.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedCategory('For You')}
                className="h-10 px-4 rounded-full bg-slate-100 text-sm font-semibold text-[#11111F]"
              >
                Show All Live Rooms
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('sell')}
                className="h-10 px-5 rounded-full shopon-gradient text-white text-sm font-semibold"
              >
                Go Live Now
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStreams.map((stream) => {
              const initial = stream.hostHandle.charAt(0).toUpperCase();
              return (
                <article
                  key={stream.id}
                  className="group flex flex-col gap-2.5"
                >
                  {/* Seller Header Row (matches cardvault_live > | Trading Cards layout) */}
                  <div className="flex items-center justify-between gap-3 px-0.5">
                    <button
                      type="button"
                      onClick={() => setActiveStreamId(stream.id)}
                      className="flex items-center gap-2.5 min-w-0 text-left group/seller"
                    >
                      <span className="w-8 h-8 rounded-full bg-[#FF0066] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                        {initial}
                      </span>
                      <span className="font-display font-bold text-sm text-[#11111F] truncate group-hover/seller:text-[#FF007A] transition-colors">
                        {stream.hostHandle}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                    <span className="text-xs font-semibold text-[#FF007A] whitespace-nowrap shrink-0">
                      {stream.category}
                    </span>
                  </div>

                  {/* Live Broadcast Card */}
                  <button
                    type="button"
                    onClick={() => setActiveStreamId(stream.id)}
                    className="relative w-full text-left rounded-2xl overflow-hidden bg-white border border-slate-200/80 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF007A]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                      <SafeImage
                        src={stream.coverImage}
                        alt={stream.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                      {/* Live Viewer Indicator */}
                      <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF0066] text-white text-xs font-bold shadow-sm tabular-nums">
                        <Play className="w-3 h-3 fill-white" />
                        <span>Live</span>
                        <span aria-hidden="true">·</span>
                        <span>{stream.viewerCount}</span>
                      </div>

                      {/* Overlay Lot & Active Bid Info */}
                      <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-3 text-white">
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm md:text-[15px] leading-snug line-clamp-1">
                            {stream.title}
                          </p>
                          <p className="text-xs text-white/85 truncate mt-0.5">
                            Live Lot: {stream.lotTitle}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <span className="block text-[10px] text-white/80 font-medium">
                            {stream.bidCount} bids
                          </span>
                          <span className="font-mono text-base font-bold tabular-nums">
                            {formatCurrency(stream.currentBid)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
