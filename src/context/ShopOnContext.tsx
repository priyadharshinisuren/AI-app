import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  addCartItemApi,
  advanceLiveLotApi,
  cancelOrderApi,
  createListingApi,
  createLiveSocketUrl,
  createNotificationApi,
  deleteListingApi,
  depositWalletApi,
  endLiveStreamApi,
  fetchListingsApi,
  fetchLiveStreamsApi,
  fetchMeApi,
  markAllNotificationsReadApi,
  placeOrderApi,
  registerLiveStreamApi,
  removeCartItemApi,
  submitLiveBidApi,
  submitLiveMessageApi,
  updateCartItemQtyApi,
  updateListingStatusApi,
  updateProfileApi,
  type BackendRoomSnapshot,
  type LiveSocketEvent,
} from '../lib/api';
import {
  BLUEPRINT_LIMITS,
  clampText,
  generateDocId,
  sanitizeHandle,
  sanitizeId,
} from '../lib/validation';
import { CURATED_LISTINGS, CURATED_STREAMS, INITIAL_STREAM_MESSAGES } from '../data/catalog';
import type {
  AppTab,
  CartItem,
  CategoryFilter,
  ItemCondition,
  Listing,
  LiveStream,
  Order,
  ShopCategory,
  StreamMessage,
  UserNotification,
  UserPrivate,
  WalletTransaction,
} from '../types/shopon';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface CreateListingInput {
  title: string;
  description: string;
  category: ShopCategory;
  condition: ItemCondition;
  price: number;
  stock: number;
  imageUrl: string;
}

interface StartStreamInput {
  title: string;
  category: ShopCategory;
  lotTitle: string;
  startingBid: number;
  coverImage: string;
}

interface CheckoutInput {
  buyerName: string;
  shippingAddress: string;
  shippingPhone: string;
  paymentMethod: 'wallet' | 'card' | 'cod';
  couponCode?: string;
}

interface ShopOnContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserPrivate | null;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: CategoryFilter;
  setSelectedCategory: (cat: CategoryFilter) => void;
  walletOpen: boolean;
  setWalletOpen: (open: boolean) => void;
  notificationsOpen: boolean;
  setNotificationsOpen: (open: boolean) => void;
  activeStreamId: string | null;
  setActiveStreamId: (id: string | null) => void;
  streams: LiveStream[];
  listings: Listing[];
  cart: CartItem[];
  orders: Order[];
  transactions: WalletTransaction[];
  notifications: UserNotification[];
  unreadCount: number;
  localStreamMessages: Record<string, StreamMessage[]>;
  toast: ToastState | null;
  showToast: (message: string, tone?: 'success' | 'info' | 'error') => void;
  refreshAccountData: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateProfileInfo: (input: {
    displayName: string;
    handle: string;
    shippingName: string;
    shippingAddress: string;
    shippingPhone: string;
  }) => Promise<void>;
  depositWalletFunds: (amount: number, description?: string) => Promise<void>;
  addToCart: (listing: Listing) => Promise<void>;
  updateCartQty: (itemId: string, delta: number) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  placeOrder: (input: CheckoutInput) => Promise<Order | null>;
  cancelOrder: (orderId: string) => Promise<void>;
  createListing: (input: CreateListingInput) => Promise<Listing | null>;
  updateListingStatus: (listingId: string, status: 'active' | 'sold' | 'archived') => Promise<void>;
  deleteListing: (listingId: string) => Promise<void>;
  startLiveStream: (input: StartStreamInput) => Promise<LiveStream | null>;
  endLiveStream: (streamId: string) => Promise<void>;
  advanceStreamLot: (streamId: string, nextLotTitle: string, startingBid: number) => Promise<void>;
  awardStreamLot: (stream: LiveStream) => Promise<void>;
  placeBid: (stream: LiveStream, amount: number) => Promise<boolean>;
  sendStreamMessage: (stream: LiveStream, text: string, kind?: 'chat' | 'bid' | 'system') => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const LOCAL_CART_KEY = 'shopon_guest_cart_v1';

const ShopOnContext = createContext<ShopOnContextValue | null>(null);

export function ShopOnProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserPrivate | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('For You');
  const [walletOpen, setWalletOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [activeStreamId, setActiveStreamId] = useState<string | null>(null);

  const [backendStreams, setBackendStreams] = useState<Record<string, BackendRoomSnapshot>>({});
  const [backendListings, setBackendListings] = useState<Listing[] | null>(null);
  const wsRef = React.useRef<WebSocket | null>(null);
  const activeStreamRef = React.useRef<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [localStreamMessages, setLocalStreamMessages] = useState<Record<string, StreamMessage[]>>(
    INITIAL_STREAM_MESSAGES,
  );
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3400);
  }, []);

  // Load authenticated user bootstrap data from PostgreSQL backend (/api/me)
  const refreshAccountData = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const data = await fetchMeApi();
      setProfile(data.profile);
      setCart(data.cart);
      setOrders(data.orders);
      setTransactions(data.transactions);
      setNotifications(data.notifications);
    } catch (err) {
      console.error('Failed to sync account from PostgreSQL backend:', err);
    }
  }, []);

  // Firebase Auth listener -> syncs user profile & account data with PostgreSQL
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setOrders([]);
        setTransactions([]);
        setNotifications([]);
        try {
          const saved = localStorage.getItem(LOCAL_CART_KEY);
          setCart(saved ? (JSON.parse(saved) as CartItem[]) : []);
        } catch {
          setCart([]);
        }
      } else {
        void refreshAccountData();
      }
    });
    return unsubscribe;
  }, [refreshAccountData]);

  // Persist guest cart locally when signed out
  useEffect(() => {
    if (!user && authReady) {
      try {
        localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(cart));
      } catch {
        // ignore storage quota
      }
    }
  }, [cart, user, authReady]);

  // Hydrate listings from PostgreSQL backend
  useEffect(() => {
    let active = true;
    void fetchListingsApi()
      .then((res) => {
        if (active) setBackendListings(res.listings);
      })
      .catch(() => {
        // fall back to curated defaults if backend is restarting
      });
    return () => {
      active = false;
    };
  }, []);

  // Connect to real-time Express WebSocket Live Gateway (/ws/live) backed by PostgreSQL
  useEffect(() => {
    let closed = false;
    let reconnectTimer: number | null = null;

    const applySnapshot = (snap: BackendRoomSnapshot) => {
      setBackendStreams((prev) => ({ ...prev, [snap.id]: snap }));
      if (snap.messages && snap.messages.length > 0) {
        setLocalStreamMessages((prev) => {
          const existing = prev[snap.id] || [];
          const byId = new Map<string, StreamMessage>();
          for (const m of [...existing, ...snap.messages]) {
            byId.set(m.id, m);
          }
          const merged = Array.from(byId.values()).sort((a, b) => a.createdAtMs - b.createdAtMs);
          return { ...prev, [snap.id]: merged.slice(-60) };
        });
      }
    };

    const appendMessage = (streamId: string, msg: StreamMessage) => {
      setLocalStreamMessages((prev) => {
        const list = prev[streamId] || [];
        if (list.some((m) => m.id === msg.id)) return prev;
        return { ...prev, [streamId]: [...list, msg].slice(-60) };
      });
    };

    void fetchLiveStreamsApi()
      .then((res) => {
        if (closed) return;
        for (const s of res.streams) {
          applySnapshot(s);
        }
      })
      .catch(() => {
        // fall back to curated defaults if backend is restarting
      });

    const connect = () => {
      if (closed) return;
      try {
        const ws = new WebSocket(createLiveSocketUrl());
        wsRef.current = ws;

        ws.onopen = () => {
          if (activeStreamRef.current) {
            ws.send(JSON.stringify({ type: 'join', streamId: activeStreamRef.current }));
          }
        };

        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(String(event.data)) as LiveSocketEvent;
            if (payload.type === 'init') {
              for (const s of payload.streams) applySnapshot(s);
            } else if (payload.type === 'room:state' || payload.type === 'stream:created') {
              applySnapshot(payload.stream);
            } else if (payload.type === 'bid:placed' || payload.type === 'lot:updated') {
              applySnapshot(payload.stream);
              appendMessage(payload.stream.id, payload.message);
            } else if (payload.type === 'chat:message') {
              appendMessage(payload.streamId, payload.message);
            } else if (payload.type === 'presence:update') {
              setBackendStreams((prev) => {
                const cur = prev[payload.streamId];
                if (!cur) return prev;
                return {
                  ...prev,
                  [payload.streamId]: { ...cur, viewerCount: payload.viewerCount },
                };
              });
            } else if (payload.type === 'stream:ended') {
              setBackendStreams((prev) => {
                const cur = prev[payload.streamId];
                if (!cur) return prev;
                return { ...prev, [payload.streamId]: { ...cur, status: 'ended' } };
              });
            }
          } catch {
            // ignore malformed frames
          }
        };

        ws.onclose = () => {
          if (wsRef.current === ws) wsRef.current = null;
          if (!closed) {
            reconnectTimer = window.setTimeout(connect, 2500);
          }
        };
      } catch {
        if (!closed) {
          reconnectTimer = window.setTimeout(connect, 3000);
        }
      }
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  // Join/leave WebSocket room whenever activeStreamId changes
  useEffect(() => {
    const prevId = activeStreamRef.current;
    activeStreamRef.current = activeStreamId;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    if (prevId && prevId !== activeStreamId) {
      ws.send(JSON.stringify({ type: 'leave', streamId: prevId }));
    }
    if (activeStreamId) {
      ws.send(JSON.stringify({ type: 'join', streamId: activeStreamId }));
    }
  }, [activeStreamId]);

  const streams = useMemo(() => {
    const serverEntries = Object.values(backendStreams);
    if (serverEntries.length === 0) {
      return CURATED_STREAMS;
    }
    return serverEntries
      .filter((s) => s.status === 'live')
      .map((snap) => ({
        id: snap.id,
        hostId: snap.hostId,
        hostHandle: snap.hostHandle,
        title: snap.title,
        category: snap.category,
        lotTitle: snap.lotTitle,
        coverImage: snap.coverImage,
        startingBid: snap.startingBid,
        currentBid: snap.currentBid,
        bidCount: snap.bidCount,
        highestBidderId: snap.highestBidderId,
        highestBidderHandle: snap.highestBidderHandle,
        viewerCount: snap.viewerCount,
        status: snap.status,
        visibility: 'public' as const,
        isCurated: snap.isCurated ?? snap.hostId.startsWith('curated_'),
        lotEndsAtMs: snap.lotEndsAtMs,
        createdAtMs: snap.createdAtMs,
      }))
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  }, [backendStreams]);

  const listings = useMemo(() => {
    return backendListings !== null ? backendListings : CURATED_LISTINGS;
  }, [backendListings]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await refreshAccountData();
      showToast(`Signed in as ${result.user.displayName || result.user.email}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Unable to complete Google sign-in. Please allow popups and try again.', 'error');
      }
    }
  }, [refreshAccountData, showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out of ShopOn', 'info');
  }, [showToast]);

  const updateProfileInfo = useCallback(
    async (input: {
      displayName: string;
      handle: string;
      shippingName: string;
      shippingAddress: string;
      shippingPhone: string;
    }) => {
      if (!user) return;
      try {
        const res = await updateProfileApi(input);
        setProfile(res.profile);
        showToast('Account details updated');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update account.', 'error');
      }
    },
    [user, showToast],
  );

  const depositWalletFunds = useCallback(
    async (amount: number, customDescription?: string) => {
      if (!user || !profile) {
        showToast('Sign in with Google to top up your ShopOn Wallet.', 'info');
        return;
      }
      try {
        const res = await depositWalletApi(amount, customDescription);
        setProfile(res.profile);
        setTransactions((prev) => [res.transaction, ...prev]);
        setNotifications((prev) => [res.notification, ...prev]);
        showToast(`${res.transaction.description} (+$${res.transaction.amount})`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to credit wallet.', 'error');
      }
    },
    [user, profile, showToast],
  );

  const addToCart = useCallback(
    async (listing: Listing) => {
      if (!user) {
        setCart((prev) => {
          const existing = prev.find((i) => i.listingId === listing.id);
          if (existing) {
            return prev.map((i) =>
              i.listingId === listing.id ? { ...i, quantity: Math.min(i.quantity + 1, 99) } : i,
            );
          }
          return [
            ...prev,
            {
              id: sanitizeId(`cart_${listing.id}`),
              userId: 'guest',
              listingId: listing.id,
              title: clampText(listing.title, 120),
              category: listing.category,
              sellerHandle: sanitizeHandle(listing.sellerHandle),
              imageUrl: clampText(listing.imageUrl, 400),
              price: listing.price,
              quantity: 1,
            },
          ];
        });
        showToast(`Added "${listing.title}" to cart`);
        return;
      }

      try {
        const res = await addCartItemApi({
          listingId: listing.id,
          title: listing.title,
          category: listing.category,
          sellerHandle: listing.sellerHandle,
          imageUrl: listing.imageUrl,
          price: listing.price,
        });
        setCart((prev) => {
          const exists = prev.some((i) => i.id === res.item.id);
          return exists
            ? prev.map((i) => (i.id === res.item.id ? res.item : i))
            : [res.item, ...prev];
        });
        showToast(`Added "${listing.title}" to cart`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to add item to cart.', 'error');
      }
    },
    [user, showToast],
  );

  const updateCartQty = useCallback(
    async (itemId: string, delta: number) => {
      const target = cart.find((i) => i.id === itemId);
      if (!target) return;
      const nextQty = target.quantity + delta;

      if (!user) {
        if (nextQty <= 0) {
          setCart((prev) => prev.filter((i) => i.id !== itemId));
        } else {
          setCart((prev) =>
            prev.map((i) => (i.id === itemId ? { ...i, quantity: Math.min(nextQty, 99) } : i)),
          );
        }
        return;
      }

      try {
        const res = await updateCartItemQtyApi(itemId, delta);
        if (res.deleted) {
          setCart((prev) => prev.filter((i) => i.id !== itemId));
        } else {
          setCart((prev) => prev.map((i) => (i.id === itemId ? res.item : i)));
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update cart.', 'error');
      }
    },
    [user, cart, showToast],
  );

  const removeFromCart = useCallback(
    async (itemId: string) => {
      if (!user) {
        setCart((prev) => prev.filter((i) => i.id !== itemId));
        return;
      }
      try {
        await removeCartItemApi(itemId);
        setCart((prev) => prev.filter((i) => i.id !== itemId));
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to remove item.', 'error');
      }
    },
    [user, showToast],
  );

  const placeOrder = useCallback(
    async (input: CheckoutInput): Promise<Order | null> => {
      if (cart.length === 0) return null;
      if (!user || !profile) {
        showToast('Please sign in with Google to place and track your order.', 'info');
        return null;
      }

      try {
        const res = await placeOrderApi(input);
        setOrders((prev) => [res.order, ...prev]);
        setCart([]);
        setProfile((prev) => (prev ? { ...prev, walletBalance: res.walletBalance } : prev));
        if (res.transaction) {
          setTransactions((prev) => [res.transaction!, ...prev]);
        }
        setNotifications((prev) => [res.notification, ...prev]);
        showToast(`Order #${res.order.id.slice(-6).toUpperCase()} confirmed!`);
        return res.order;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to place order.', 'error');
        return null;
      }
    },
    [cart, user, profile, showToast],
  );

  const cancelOrder = useCallback(
    async (orderId: string) => {
      if (!user) return;
      try {
        await cancelOrderApi(orderId);
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)),
        );
        showToast('Order cancelled', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to cancel order.', 'error');
      }
    },
    [user, showToast],
  );

  const createListing = useCallback(
    async (input: CreateListingInput): Promise<Listing | null> => {
      if (!user || !profile) {
        showToast('Sign in with Google to publish a pinned drop on ShopOn.', 'info');
        return null;
      }
      try {
        const res = await createListingApi(input);
        setBackendListings((prev) => [res.listing, ...(prev || CURATED_LISTINGS)]);
        setNotifications((prev) => [res.notification, ...prev]);
        showToast(`Pinned "${res.listing.title}" in ${res.listing.category}`);
        return res.listing;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to publish listing.', 'error');
        return null;
      }
    },
    [user, profile, showToast],
  );

  const updateListingStatus = useCallback(
    async (listingId: string, status: 'active' | 'sold' | 'archived') => {
      if (!user) return;
      try {
        const res = await updateListingStatusApi(listingId, status);
        setBackendListings((prev) => {
          const list = prev || [];
          if (status === 'archived') {
            return list.filter((l) => l.id !== listingId);
          }
          return list.map((l) => (l.id === listingId ? res.listing : l));
        });
        showToast(`Listing marked as ${status}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update listing.', 'error');
      }
    },
    [user, showToast],
  );

  const deleteListing = useCallback(
    async (listingId: string) => {
      if (!user) return;
      try {
        await deleteListingApi(listingId);
        setBackendListings((prev) => (prev || []).filter((l) => l.id !== listingId));
        showToast('Listing removed', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to delete listing.', 'error');
      }
    },
    [user, showToast],
  );

  const startLiveStream = useCallback(
    async (input: StartStreamInput): Promise<LiveStream | null> => {
      if (!user || !profile) {
        showToast('Sign in with Google to start a live shopping show.', 'info');
        return null;
      }
      const streamId = generateDocId('show');
      const startBid = Math.max(1, Math.min(100000, Number(input.startingBid)));
      try {
        const res = await registerLiveStreamApi({
          id: streamId,
          hostHandle: sanitizeHandle(profile.handle),
          title: clampText(input.title, BLUEPRINT_LIMITS.titleMax),
          category: input.category,
          lotTitle: clampText(input.lotTitle, BLUEPRINT_LIMITS.titleMax),
          coverImage: clampText(input.coverImage, BLUEPRINT_LIMITS.imageUrlMax),
          startingBid: startBid,
        });
        setBackendStreams((prev) => ({ ...prev, [res.stream.id]: res.stream }));
        if (res.stream.messages.length > 0) {
          setLocalStreamMessages((prev) => ({ ...prev, [res.stream.id]: res.stream.messages }));
        }
        showToast('Your ShopOn live show is now on air!');
        setActiveStreamId(res.stream.id);
        return {
          ...res.stream,
          visibility: 'public',
          isCurated: false,
        };
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to launch live show.', 'error');
        return null;
      }
    },
    [user, profile, showToast],
  );

  const endLiveStream = useCallback(
    async (streamId: string) => {
      if (!user) return;
      try {
        await endLiveStreamApi(streamId);
        setBackendStreams((prev) => {
          const cur = prev[streamId];
          if (!cur) return prev;
          return { ...prev, [streamId]: { ...cur, status: 'ended' } };
        });
        setActiveStreamId((cur) => (cur === streamId ? null : cur));
        showToast('Live show ended', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to end live show.', 'error');
      }
    },
    [user, showToast],
  );

  const advanceStreamLot = useCallback(
    async (streamId: string, nextLotTitle: string, startingBid: number) => {
      if (!user) return;
      const cleanBid = Math.max(1, Math.min(100000, Number(startingBid)));
      try {
        const res = await advanceLiveLotApi(streamId, {
          lotTitle: clampText(nextLotTitle, 120),
          startingBid: cleanBid,
        });
        setBackendStreams((prev) => ({ ...prev, [res.stream.id]: res.stream }));
        showToast('Next auction lot is now live!');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to advance lot.', 'error');
      }
    },
    [user, showToast],
  );

  const awardStreamLot = useCallback(
    async (stream: LiveStream) => {
      if (!user || !profile) return;
      const winnerHandle = stream.highestBidderHandle || 'live_bidder';
      try {
        await submitLiveMessageApi(stream.id, {
          senderHandle: sanitizeHandle(profile.handle),
          text: `SOLD! @${winnerHandle} won "${stream.lotTitle}" for $${stream.currentBid}!`,
          kind: 'system',
        });
        const notifRes = await createNotificationApi({
          title: 'Auction Lot Sold',
          body: `Sold "${stream.lotTitle}" to @${winnerHandle} for $${stream.currentBid}.`,
          kind: 'bid',
        });
        setNotifications((prev) => [notifRes.notification, ...prev]);
        showToast(`Sold to @${winnerHandle} for $${stream.currentBid}!`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to award lot.', 'error');
      }
    },
    [user, profile, showToast],
  );

  const sendStreamMessage = useCallback(
    async (stream: LiveStream, text: string, kind: 'chat' | 'bid' | 'system' = 'chat') => {
      const cleanText = clampText(text, BLUEPRINT_LIMITS.messageMax);
      if (!cleanText) return;
      const senderHandle = profile ? sanitizeHandle(profile.handle) : 'guest_shopper';
      try {
        const res = await submitLiveMessageApi(stream.id, {
          text: cleanText,
          senderHandle,
          kind,
        });
        setLocalStreamMessages((prev) => {
          const list = prev[stream.id] || [];
          if (list.some((m) => m.id === res.message.id)) return prev;
          return { ...prev, [stream.id]: [...list, res.message].slice(-60) };
        });
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to send chat message.', 'error');
      }
    },
    [profile, showToast],
  );

  const placeBid = useCallback(
    async (stream: LiveStream, amount: number): Promise<boolean> => {
      const nextAmount = Math.round(amount * 100) / 100;
      if (nextAmount <= stream.currentBid) {
        showToast(`Bid must be higher than $${stream.currentBid}.`, 'error');
        return false;
      }
      const bidderHandle = profile ? sanitizeHandle(profile.handle) : 'guest_bidder';
      try {
        const res = await submitLiveBidApi(stream.id, {
          amount: nextAmount,
          bidderHandle,
        });
        setBackendStreams((prev) => ({ ...prev, [stream.id]: res.stream }));
        setLocalStreamMessages((prev) => {
          const list = prev[stream.id] || [];
          if (list.some((m) => m.id === res.message.id)) return prev;
          return { ...prev, [stream.id]: [...list, res.message].slice(-60) };
        });
        showToast(`You're the high bidder at $${nextAmount}!`);
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Bid rejected by server.', 'error');
        return false;
      }
    },
    [profile, showToast],
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!user) return;
    try {
      await markAllNotificationsReadApi();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // ignore transient error
    }
  }, [user]);

  const value = useMemo<ShopOnContextValue>(
    () => ({
      user,
      authReady,
      profile,
      activeTab,
      setActiveTab,
      searchQuery,
      setSearchQuery,
      selectedCategory,
      setSelectedCategory,
      walletOpen,
      setWalletOpen,
      notificationsOpen,
      setNotificationsOpen,
      activeStreamId,
      setActiveStreamId,
      streams,
      listings,
      cart,
      orders,
      transactions,
      notifications,
      unreadCount,
      localStreamMessages,
      toast,
      showToast,
      refreshAccountData,
      signInWithGoogle,
      signOutUser,
      updateProfileInfo,
      depositWalletFunds,
      addToCart,
      updateCartQty,
      removeFromCart,
      placeOrder,
      cancelOrder,
      createListing,
      updateListingStatus,
      deleteListing,
      startLiveStream,
      endLiveStream,
      advanceStreamLot,
      awardStreamLot,
      placeBid,
      sendStreamMessage,
      markAllNotificationsRead,
    }),
    [
      user,
      authReady,
      profile,
      activeTab,
      searchQuery,
      selectedCategory,
      walletOpen,
      notificationsOpen,
      activeStreamId,
      streams,
      listings,
      cart,
      orders,
      transactions,
      notifications,
      unreadCount,
      localStreamMessages,
      toast,
      showToast,
      refreshAccountData,
      signInWithGoogle,
      signOutUser,
      updateProfileInfo,
      depositWalletFunds,
      addToCart,
      updateCartQty,
      removeFromCart,
      placeOrder,
      cancelOrder,
      createListing,
      updateListingStatus,
      deleteListing,
      startLiveStream,
      endLiveStream,
      advanceStreamLot,
      awardStreamLot,
      placeBid,
      sendStreamMessage,
      markAllNotificationsRead,
    ],
  );

  return <ShopOnContext.Provider value={value}>{children}</ShopOnContext.Provider>;
}

export function useShopOn() {
  const ctx = useContext(ShopOnContext);
  if (!ctx) {
    throw new Error('useShopOn must be used within ShopOnProvider');
  }
  return ctx;
}
