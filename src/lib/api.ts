import { auth } from './firebase';
import type {
  CartItem,
  ItemCondition,
  Listing,
  Order,
  ShopCategory,
  StreamMessage,
  UserNotification,
  UserPrivate,
  WalletTransaction,
} from '../types/shopon';

export interface BackendRoomSnapshot {
  id: string;
  hostId: string;
  hostHandle: string;
  title: string;
  category: ShopCategory;
  lotTitle: string;
  coverImage: string;
  startingBid: number;
  currentBid: number;
  bidCount: number;
  highestBidderId?: string;
  highestBidderHandle?: string;
  viewerCount: number;
  status: 'live' | 'ended';
  isCurated?: boolean;
  lotEndsAtMs: number;
  createdAtMs: number;
  messages: StreamMessage[];
}

export interface ServerTicketDto {
  id: string;
  userId: string;
  kind: 'support' | 'report' | 'tax_exemption';
  subject: string;
  details: string;
  status: 'open' | 'under_review';
  createdAtMs: number;
}

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  label: string;
  discount: number;
  shipping: number;
  total: number;
}

export interface OrderQuoteResult {
  subtotal: number;
  discount: number;
  shipping: number;
  totalAmount: number;
  itemCount: number;
  appliedCoupon: string | null;
}

export interface UserBootstrapResponse {
  profile: UserPrivate;
  cart: CartItem[];
  orders: Order[];
  transactions: WalletTransaction[];
  notifications: UserNotification[];
  redeemedGiftCards: string[];
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    } catch {
      // proceed unauthenticated for public endpoints
    }
  }
  return headers;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers as Record<string, string> | undefined),
    },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

// --- User Account & Bootstrap ---

export async function fetchMeApi(): Promise<UserBootstrapResponse> {
  return apiRequest('/api/me');
}

export async function updateProfileApi(payload: {
  displayName: string;
  handle: string;
  shippingName: string;
  shippingAddress: string;
  shippingPhone: string;
}): Promise<{ profile: UserPrivate }> {
  return apiRequest('/api/me/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function depositWalletApi(
  amount: number,
  description?: string,
): Promise<{
  profile: UserPrivate;
  transaction: WalletTransaction;
  notification: UserNotification;
}> {
  return apiRequest('/api/wallet/deposit', {
    method: 'POST',
    body: JSON.stringify({ amount, description }),
  });
}

// --- Live Streams ---

export async function fetchLiveStreamsApi(): Promise<{
  streams: BackendRoomSnapshot[];
  serverTimeMs: number;
}> {
  return apiRequest('/api/streams');
}

export async function registerLiveStreamApi(payload: {
  id: string;
  hostHandle: string;
  title: string;
  category: ShopCategory;
  lotTitle: string;
  coverImage: string;
  startingBid: number;
}): Promise<{ stream: BackendRoomSnapshot }> {
  return apiRequest('/api/streams', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitLiveBidApi(
  streamId: string,
  payload: { amount: number; bidderHandle: string },
): Promise<{ ok: true; stream: BackendRoomSnapshot; message: StreamMessage }> {
  return apiRequest(`/api/streams/${encodeURIComponent(streamId)}/bids`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitLiveMessageApi(
  streamId: string,
  payload: { text: string; senderHandle: string; kind?: 'chat' | 'bid' | 'system' },
): Promise<{ ok: true; message: StreamMessage }> {
  return apiRequest(`/api/streams/${encodeURIComponent(streamId)}/messages`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function advanceLiveLotApi(
  streamId: string,
  payload: { lotTitle: string; startingBid: number },
): Promise<{ stream: BackendRoomSnapshot }> {
  return apiRequest(`/api/streams/${encodeURIComponent(streamId)}/next-lot`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function endLiveStreamApi(streamId: string): Promise<{ ok: true }> {
  return apiRequest(`/api/streams/${encodeURIComponent(streamId)}/end`, {
    method: 'POST',
  });
}

// --- Listings (Pinned Drops) ---

export async function fetchListingsApi(): Promise<{ listings: Listing[] }> {
  return apiRequest('/api/listings');
}

export async function createListingApi(payload: {
  title: string;
  description: string;
  category: ShopCategory;
  condition: ItemCondition;
  price: number;
  stock: number;
  imageUrl: string;
}): Promise<{ listing: Listing; notification: UserNotification }> {
  return apiRequest('/api/listings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateListingStatusApi(
  listingId: string,
  status: 'active' | 'sold' | 'archived',
): Promise<{ listing: Listing }> {
  return apiRequest(`/api/listings/${encodeURIComponent(listingId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function deleteListingApi(listingId: string): Promise<{ ok: true }> {
  return apiRequest(`/api/listings/${encodeURIComponent(listingId)}`, {
    method: 'DELETE',
  });
}

// --- Cart ---

export async function addCartItemApi(payload: {
  listingId: string;
  title: string;
  category: ShopCategory;
  sellerHandle: string;
  imageUrl: string;
  price: number;
}): Promise<{ item: CartItem }> {
  return apiRequest('/api/cart/items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCartItemQtyApi(
  itemId: string,
  delta: number,
): Promise<{ deleted: true } | { deleted: false; item: CartItem }> {
  return apiRequest(`/api/cart/items/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ delta }),
  });
}

export async function removeCartItemApi(itemId: string): Promise<{ ok: true }> {
  return apiRequest(`/api/cart/items/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
  });
}

// --- Orders & Coupons ---

export async function placeOrderApi(payload: {
  buyerName: string;
  shippingAddress: string;
  shippingPhone: string;
  paymentMethod: 'wallet' | 'card' | 'cod';
  couponCode?: string;
}): Promise<{
  order: Order;
  walletBalance: number;
  transaction?: WalletTransaction;
  notification: UserNotification;
}> {
  return apiRequest('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function cancelOrderApi(orderId: string): Promise<{ ok: true }> {
  return apiRequest(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
  });
}

export async function validateCouponApi(
  code: string,
  subtotal: number,
): Promise<CouponValidationResult> {
  return apiRequest('/api/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
  });
}

export async function requestOrderQuoteApi(
  items: { price: number; quantity: number }[],
  couponCode?: string,
): Promise<OrderQuoteResult> {
  return apiRequest('/api/orders/quote', {
    method: 'POST',
    body: JSON.stringify({ items, couponCode }),
  });
}

// --- Notifications ---

export async function createNotificationApi(payload: {
  title: string;
  body: string;
  kind: UserNotification['kind'];
}): Promise<{ notification: UserNotification }> {
  return apiRequest('/api/notifications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function markAllNotificationsReadApi(): Promise<{ ok: true }> {
  return apiRequest('/api/notifications/read-all', {
    method: 'POST',
  });
}

// --- Gift Cards & Support Tickets ---

export async function redeemGiftCardApi(code: string): Promise<{
  ok: true;
  code: string;
  value: number;
  walletBalance: number;
  transaction: WalletTransaction;
  notification: UserNotification;
}> {
  return apiRequest('/api/gift-cards/redeem', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export async function fetchSupportTicketsApi(): Promise<{ tickets: ServerTicketDto[] }> {
  return apiRequest('/api/support/tickets');
}

export async function submitSupportTicketApi(payload: {
  kind: 'support' | 'report' | 'tax_exemption';
  subject: string;
  details: string;
}): Promise<{ ticket: ServerTicketDto }> {
  return apiRequest('/api/support/tickets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// --- WebSocket Events ---

export type LiveSocketEvent =
  | { type: 'init'; streams: BackendRoomSnapshot[]; serverTimeMs: number }
  | { type: 'room:state'; stream: BackendRoomSnapshot; serverTimeMs: number }
  | { type: 'stream:created'; stream: BackendRoomSnapshot }
  | { type: 'stream:ended'; streamId: string }
  | { type: 'presence:update'; streamId: string; viewerCount: number }
  | { type: 'bid:placed'; stream: BackendRoomSnapshot; message: StreamMessage; serverTimeMs: number }
  | { type: 'lot:updated'; stream: BackendRoomSnapshot; message: StreamMessage; serverTimeMs: number }
  | { type: 'chat:message'; streamId: string; message: StreamMessage };

export function createLiveSocketUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/live`;
}
