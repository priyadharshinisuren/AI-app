import { useMemo, useState } from 'react';
import { PackagePlus, Play, Radio, Trash2 } from 'lucide-react';
import { useShopOn } from '../context/ShopOnContext';
import { ARTWORK_PRESETS } from '../data/catalog';
import { BLUEPRINT_LIMITS, SHOP_CATEGORIES, formatCurrency } from '../lib/validation';
import type { ItemCondition, ShopCategory } from '../types/shopon';
import { SafeImage } from './SafeImage';

type StudioTab = 'list' | 'live' | 'manage';

export function SellView() {
  const {
    user,
    signInWithGoogle,
    listings,
    streams,
    createListing,
    updateListingStatus,
    deleteListing,
    startLiveStream,
    endLiveStream,
    setActiveStreamId,
    setActiveTab,
  } = useShopOn();

  const [tab, setTab] = useState<StudioTab>('live');
  const [submitting, setSubmitting] = useState(false);

  // Listing form state
  const [itemTitle, setItemTitle] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemCategory, setItemCategory] = useState<ShopCategory>('Trading Cards');
  const [itemCondition, setItemCondition] = useState<ItemCondition>('Mint');
  const [itemPrice, setItemPrice] = useState('45');
  const [itemStock, setItemStock] = useState('1');
  const [itemImage, setItemImage] = useState(ARTWORK_PRESETS[0].url);

  // Live stream form state
  const [showTitle, setShowTitle] = useState('');
  const [showCategory, setShowCategory] = useState<ShopCategory>('Trading Cards');
  const [lotTitle, setLotTitle] = useState('');
  const [startingBid, setStartingBid] = useState('5');
  const [coverImage, setCoverImage] = useState(ARTWORK_PRESETS[0].url);

  const myListings = useMemo(
    () => (user ? listings.filter((l) => l.sellerId === user.uid && !l.isCurated) : []),
    [listings, user],
  );

  const myStreams = useMemo(
    () => (user ? streams.filter((s) => s.hostId === user.uid && !s.isCurated) : []),
    [streams, user],
  );

  const handlePublishListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const created = await createListing({
        title: itemTitle,
        description: itemDesc,
        category: itemCategory,
        condition: itemCondition,
        price: Number(itemPrice),
        stock: Number(itemStock),
        imageUrl: itemImage,
      });
      if (created) {
        setItemTitle('');
        setItemDesc('');
        setActiveTab('explore');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartLive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const created = await startLiveStream({
        title: showTitle,
        category: showCategory,
        lotTitle,
        startingBid: Number(startingBid),
        coverImage,
      });
      if (created) {
        setShowTitle('');
        setLotTitle('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-extrabold text-[#11111F] tracking-tight">
          Live Seller Studio
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Go live in seconds, run real-time auctions, and pin instant drops inside your broadcast.
        </p>
      </div>

      {!user && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-display font-bold text-[#11111F]">Sign in to go live on ShopOn</p>
            <p className="text-sm text-slate-500">
              Connect your Google account to host live auctions, pin show drops, and manage broadcasts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="h-11 px-6 rounded-full shopon-gradient text-white text-sm font-semibold whitespace-nowrap shrink-0"
          >
            Sign in with Google
          </button>
        </div>
      )}

      {/* Segmented Switcher (Go Live first) */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-200/70">
        <button
          type="button"
          onClick={() => setTab('live')}
          className={`h-10 rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
            tab === 'live' ? 'bg-white text-[#11111F] shadow-xs' : 'text-slate-600 hover:text-[#11111F]'
          }`}
        >
          <Radio className="w-4 h-4 text-[#FF007A]" />
          Go Live
        </button>
        <button
          type="button"
          onClick={() => setTab('list')}
          className={`h-10 rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
            tab === 'list' ? 'bg-white text-[#11111F] shadow-xs' : 'text-slate-600 hover:text-[#11111F]'
          }`}
        >
          <PackagePlus className="w-4 h-4" />
          Pin Drop
        </button>
        <button
          type="button"
          onClick={() => setTab('manage')}
          className={`h-10 rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
            tab === 'manage' ? 'bg-white text-[#11111F] shadow-xs' : 'text-slate-600 hover:text-[#11111F]'
          }`}
        >
          My Live ({myStreams.length + myListings.length})
        </button>
      </div>

      {/* Tab 1: List Marketplace Item */}
      {tab === 'list' && (
        <form
          onSubmit={(e) => void handlePublishListing(e)}
          className="rounded-2xl bg-white border border-slate-200 p-5 md:p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="listing-title" className="text-xs font-semibold text-slate-700">
                Item Title
              </label>
              <input
                id="listing-title"
                type="text"
                required
                minLength={BLUEPRINT_LIMITS.titleMin}
                maxLength={BLUEPRINT_LIMITS.titleMax}
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                placeholder="e.g. Sealed Holo Dragon Collector Tin"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="listing-category" className="text-xs font-semibold text-slate-700">
                Category
              </label>
              <select
                id="listing-category"
                value={itemCategory}
                onChange={(e) => setItemCategory(e.target.value as ShopCategory)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#FF007A]"
              >
                {SHOP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="listing-condition" className="text-xs font-semibold text-slate-700">
                Condition
              </label>
              <select
                id="listing-condition"
                value={itemCondition}
                onChange={(e) => setItemCondition(e.target.value as ItemCondition)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#FF007A]"
              >
                <option value="Mint">Mint</option>
                <option value="New">New</option>
                <option value="Pre-Owned">Pre-Owned</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="listing-price" className="text-xs font-semibold text-slate-700">
                Price (USD)
              </label>
              <input
                id="listing-price"
                type="number"
                required
                min={1}
                max={100000}
                step="0.01"
                value={itemPrice}
                onChange={(e) => setItemPrice(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-[#FF007A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="listing-stock" className="text-xs font-semibold text-slate-700">
                Quantity Available
              </label>
              <input
                id="listing-stock"
                type="number"
                required
                min={1}
                max={1000}
                value={itemStock}
                onChange={(e) => setItemStock(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-[#FF007A]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="listing-desc" className="text-xs font-semibold text-slate-700">
                Description
              </label>
              <textarea
                id="listing-desc"
                rows={3}
                maxLength={BLUEPRINT_LIMITS.descriptionMax}
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                placeholder="Include box details, sizing, grading, or authentication notes..."
                className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
              />
            </div>
          </div>

          {/* Visual Cover Picker */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">
              Product Photography
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {ARTWORK_PRESETS.map((preset) => {
                const selected = itemImage === preset.url;
                return (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setItemImage(preset.url);
                      setItemCategory(preset.category);
                    }}
                    className={`relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all ${
                      selected ? 'border-[#FF007A] ring-2 ring-[#FF007A]/20' : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                    title={preset.label}
                  >
                    <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={!user || submitting}
            className="w-full h-12 rounded-full shopon-gradient text-white font-display font-bold text-sm shadow-sm transition-transform active:scale-[0.99] disabled:opacity-50"
          >
            {submitting ? 'Publishing...' : 'Publish to Marketplace'}
          </button>
        </form>
      )}

      {/* Tab 2: Launch Live Auction Show */}
      {tab === 'live' && (
        <form
          onSubmit={(e) => void handleStartLive(e)}
          className="rounded-2xl bg-white border border-slate-200 p-5 md:p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="show-title" className="text-xs font-semibold text-slate-700">
                Live Show Title
              </label>
              <input
                id="show-title"
                type="text"
                required
                minLength={BLUEPRINT_LIMITS.titleMin}
                maxLength={BLUEPRINT_LIMITS.titleMax}
                value={showTitle}
                onChange={(e) => setShowTitle(e.target.value)}
                placeholder="e.g. $1 Start Midnight Grail Breaks!"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="show-category" className="text-xs font-semibold text-slate-700">
                Category
              </label>
              <select
                id="show-category"
                value={showCategory}
                onChange={(e) => setShowCategory(e.target.value as ShopCategory)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#FF007A]"
              >
                {SHOP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="show-start-bid" className="text-xs font-semibold text-slate-700">
                Starting Bid (USD)
              </label>
              <input
                id="show-start-bid"
                type="number"
                required
                min={1}
                max={100000}
                value={startingBid}
                onChange={(e) => setStartingBid(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-[#FF007A]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="show-lot" className="text-xs font-semibold text-slate-700">
                Opening Auction Lot
              </label>
              <input
                id="show-lot"
                type="text"
                required
                minLength={BLUEPRINT_LIMITS.titleMin}
                maxLength={BLUEPRINT_LIMITS.titleMax}
                value={lotTitle}
                onChange={(e) => setLotTitle(e.target.value)}
                placeholder="e.g. Graded Mint Dragon Holo Slab #01"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FF007A]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">
              Stream Cover Artwork
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {ARTWORK_PRESETS.map((preset) => {
                const selected = coverImage === preset.url;
                return (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setCoverImage(preset.url);
                      setShowCategory(preset.category);
                    }}
                    className={`relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all ${
                      selected ? 'border-[#FF007A] ring-2 ring-[#FF007A]/20' : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={!user || submitting}
            className="w-full h-12 rounded-full shopon-gradient text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-[0.99] disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-white" />
            {submitting ? 'Launching Show...' : 'Start Live Show Now'}
          </button>
        </form>
      )}

      {/* Tab 3: Manage My Studio */}
      {tab === 'manage' && (
        <div className="space-y-5">
          {myStreams.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-display font-bold text-base text-[#11111F]">My Active Live Shows</h2>
              {myStreams.map((s) => (
                <div
                  key={s.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                      <SafeImage src={s.coverImage} alt={s.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#11111F] truncate">{s.title}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {s.category} · Current Bid {formatCurrency(s.currentBid)} · {s.bidCount} bids
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveStreamId(s.id)}
                      className="h-9 px-4 rounded-full shopon-gradient text-white text-xs font-semibold"
                    >
                      Open Room
                    </button>
                    <button
                      type="button"
                      onClick={() => void endLiveStream(s.id)}
                      className="h-9 px-3.5 rounded-full bg-slate-100 hover:bg-red-50 hover:text-red-600 text-xs font-semibold text-slate-700"
                    >
                      End
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3">
            <h2 className="font-display font-bold text-base text-[#11111F]">My Marketplace Listings</h2>
            {myListings.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
                You haven&apos;t published any marketplace items yet.
              </div>
            ) : (
              myListings.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                      <SafeImage src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#11111F] truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {formatCurrency(item.price)} · {item.status} · {item.stock} in stock
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        void updateListingStatus(item.id, item.status === 'active' ? 'sold' : 'active')
                      }
                      className="h-9 px-3.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#11111F]"
                    >
                      {item.status === 'active' ? 'Mark Sold' : 'Relist'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteListing(item.id)}
                      aria-label="Delete listing"
                      className="w-9 h-9 rounded-full hover:bg-red-50 text-slate-500 hover:text-red-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
