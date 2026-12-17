export type ShopCategory =
  | 'Trading Cards'
  | 'Sneakers'
  | 'Electronics'
  | 'Fashion'
  | 'Watches'
  | 'Collectibles';

export type CategoryFilter = 'For You' | ShopCategory;

export type ItemCondition = 'Mint' | 'New' | 'Pre-Owned';

export type AppTab = 'home' | 'explore' | 'sell' | 'cart' | 'account';

export interface UserPrivate {
  uid: string;
  email: string;
  displayName: string;
  handle: string;
  walletBalance: number;
  shippingName?: string;
  shippingAddress?: string;
  shippingPhone?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Listing {
  id: string;
  sellerId: string;
  sellerHandle: string;
  title: string;
  description?: string;
  category: ShopCategory;
  condition: ItemCondition;
  price: number;
  stock: number;
  imageUrl: string;
  status: 'active' | 'sold' | 'archived';
  visibility: 'public';
  isCurated?: boolean;
  createdAtMs?: number;
}

export interface LiveStream {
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
  lotEndsAtMs?: number;
  visibility: 'public';
  isCurated?: boolean;
  createdAtMs?: number;
}

export interface StreamBid {
  id: string;
  streamId: string;
  bidderId: string;
  bidderHandle: string;
  amount: number;
  createdAtMs: number;
}

export interface StreamMessage {
  id: string;
  streamId: string;
  senderId: string;
  senderHandle: string;
  text: string;
  kind: 'chat' | 'bid' | 'system';
  createdAtMs: number;
}

export interface CartItem {
  id: string;
  userId: string;
  listingId: string;
  title: string;
  category: ShopCategory;
  sellerHandle: string;
  imageUrl: string;
  price: number;
  quantity: number;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: 'deposit' | 'purchase' | 'sale' | 'bid_win';
  amount: number;
  description: string;
  referenceId?: string;
  createdAtMs: number;
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  kind: 'order' | 'bid' | 'live' | 'wallet';
  read: boolean;
  createdAtMs: number;
}

export interface Order {
  id: string;
  buyerId: string;
  buyerName: string;
  shippingAddress: string;
  shippingPhone: string;
  paymentMethod: 'wallet' | 'card' | 'cod';
  totalAmount: number;
  itemCount: number;
  summaryTitle: string;
  primaryImageUrl: string;
  status: 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  createdAtMs: number;
}
