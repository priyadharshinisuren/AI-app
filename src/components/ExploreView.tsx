import { useMemo, useState } from 'react';
import { Gavel, Play, Plus, Radio, SlidersHorizontal, Users } from 'lucide-react';
import { useShopOn } from '../context/ShopOnContext';
import { SHOP_CATEGORIES, formatCurrency } from '../lib/validation';
import type { CategoryFilter, Listing } from '../types/shopon';
import { SafeImage } from './SafeImage';

type ExploreMode = 'shows' | 'drops';
type StreamSort = 'viewers' | 'bid_asc' | 'bids_desc' | 'newest';

export function ExploreView() {
  const {
    streams,
    listings,
    searchQuery,
    selectedCategory,
    setSelectedCategory,
    setActiveStreamId,
    addToCart,
    setActiveTab,
  } = useShopOn();

  const [mode, setMode] = useState<ExploreMode>('shows');
  const [sortBy, setSortBy] = useState<StreamSort>('viewers');

  const categories: CategoryFilter[] = ['For You', ...SHOP_CATEGORIES];
  const q = searchQuery.trim().toLowerCase();

  const filteredStreams = useMemo(() => {
    const rows = streams.filter((s) => {
      if (s.status !== 'live') return false;
      const catOk = selectedCategory === 'For You' || s.category === selectedCategory;
      const qOk =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.lotTitle.toLowerCase().includes(q) ||
        s.hostHandle.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q);
      return catOk && qOk;
    });

    const sorted = [...rows];
    if (sortBy === 'viewers') {
      sorted.sort((a, b) => b.viewerCount - a.viewerCount);
    } else if (sortBy === 'bid_asc') {
      sorted.sort((a, b) => a.currentBid - b.currentBid);
    } else if (sortBy === 'bids_desc') {
      sorted.sort((a, b) => b.bidCount - a.bidCount);
    } else {
      sorted.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    }
    return sorted;
  }, [streams, selectedCategory, q, sortBy]);

  // Every drop item is tied to an active live show so shoppers can jump into the host's live stream or quick-buy
  const liveDrops = useMemo(() => {
    return listings
      .filter((item) => {
        if (item.status !== 'active') return false;
        const catOk = selectedCategory === 'For You' || item.category === selectedCategory;
        const qOk =
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.sellerHandle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q);
        return catOk && qOk;
      })
      .map((item) => {
        const hostStream =
          streams.find((s) => s.status === 'live' && s.hostHandle === item.sellerHandle) ||
          streams.find((s) => s.status === 'live' && s.category === item.category) ||
          streams[0];
        return { item, hostStream };
      });
  }, [listings, streams, selectedCategory, q]);

  const handleQuickAdd = async (item: Listing) => {
    await addToCart(item);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-[#11111F] tracking-tight">
            Explore Live Shows
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            {filteredStreams.length} live {filteredStreams.length === 1 ? 'channel' : 'channels'} on air right now across all categories
          </p>
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            aria-label="Sort live shows"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as StreamSort)}
            className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-[#11111F] focus:outline-none focus:border-[#FF007A]"
          >
            <option value="viewers">Most Viewers Live</option>
            <option value="bid_asc">Lowest Current Bid</option>
            <option value="bids_desc">Most Active Bidding</option>
            <option value="newest">Just Went Live</option>
          </select>
        </div>
      </div>

      {/* Mode Switcher + Category Rail */}
      <div className="space-y-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70">
          <button
            type="button"
            onClick={() => setMode('shows')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              mode === 'shows' ? 'bg-white text-[#11111F] shadow-xs' : 'text-slate-600 hover:text-[#11111F]'
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-[#FF007A]" />
            Live Channels ({filteredStreams.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('drops')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              mode === 'drops' ? 'bg-white text-[#11111F] shadow-xs' : 'text-slate-600 hover:text-[#11111F]'
            }`}
          >
            <Gavel className="w-3.5 h-3.5 text-[#FF007A]" />
            Pinned Show Drops ({liveDrops.length})
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`h-9 px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#11111F] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                {cat === 'For You' ? 'All Live Categories' : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode 1: All Live Channels Grid */}
      {mode === 'shows' ? (
        filteredStreams.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-600">
              No live channels match your filter right now.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedCategory('For You')}
                className="h-10 px-4 rounded-full bg-slate-100 text-sm font-semibold text-[#11111F]"
              >
                Show All Live
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('sell')}
                className="h-10 px-5 rounded-full shopon-gradient text-white text-sm font-semibold"
              >
                Start a Live Show
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStreams.map((stream) => (
              <article
                key={stream.id}
                className="group rounded-2xl bg-white border border-slate-200/80 overflow-hidden flex flex-col justify-between hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setActiveStreamId(stream.id)}
                    className="relative block w-full aspect-[4/3] overflow-hidden bg-slate-100 text-left"
                  >
                    <SafeImage
                      src={stream.coverImage}
                      alt={stream.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF0066] text-white text-xs font-bold tabular-nums">
                      <Play className="w-3 h-3 fill-white" />
                      Live · {stream.viewerCount}
                    </div>
                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
                      <span className="text-xs font-semibold truncate">@{stream.hostHandle}</span>
                      <span className="font-mono text-sm font-bold tabular-nums">
                        {formatCurrency(stream.currentBid)}
                      </span>
                    </div>
                  </button>

                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <span className="font-semibold text-[#FF007A]">{stream.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{stream.bidCount} bids</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="w-3 h-3" />
                        {stream.viewerCount}
                      </span>
                    </div>
                    <h2 className="font-display font-bold text-[15px] text-[#11111F] line-clamp-1">
                      {stream.title}
                    </h2>
                    <p className="text-xs text-slate-600 line-clamp-1">
                      Now Bidding: {stream.lotTitle}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveStreamId(stream.id)}
                    className="w-full h-10 rounded-full shopon-gradient text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98]"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    Join Live &amp; Bid
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      ) : (
        /* Mode 2: Live-Pinned Show Drops */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {liveDrops.map(({ item, hostStream }) => (
            <article
              key={item.id}
              className="group rounded-2xl bg-white border border-slate-200/80 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  {hostStream && (
                    <button
                      type="button"
                      onClick={() => setActiveStreamId(hostStream.id)}
                      className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF0066] text-white text-[11px] font-bold shadow-sm"
                    >
                      <Play className="w-3 h-3 fill-white" />
                      In @{hostStream.hostHandle}&apos;s Live
                    </button>
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.condition}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.stock} left in show</span>
                  </div>
                  <h2 className="font-display font-bold text-sm text-[#11111F] line-clamp-2">
                    {item.title}
                  </h2>
                  <p className="font-mono text-base font-bold text-[#11111F] tabular-nums pt-0.5">
                    {formatCurrency(item.price)}
                  </p>
                </div>
              </div>

              <div className="px-4 pb-4 grid grid-cols-2 gap-2">
                {hostStream && (
                  <button
                    type="button"
                    onClick={() => setActiveStreamId(hostStream.id)}
                    className="h-10 rounded-full border border-slate-300 hover:border-[#FF007A] text-xs font-semibold text-[#11111F] inline-flex items-center justify-center gap-1 transition-colors"
                  >
                    <Play className="w-3 h-3 text-[#FF007A] fill-[#FF007A]" />
                    Watch Live
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleQuickAdd(item)}
                  className="h-10 rounded-full bg-[#11111F] hover:bg-[#FF007A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Claim Drop
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
