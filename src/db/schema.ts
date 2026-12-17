import { relations } from 'drizzle-orm';
import {
  bigint,
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  handle: text('handle').notNull(),
  walletBalance: doublePrecision('wallet_balance').notNull().default(250),
  shippingName: text('shipping_name').notNull().default(''),
  shippingAddress: text('shipping_address').notNull().default(''),
  shippingPhone: text('shipping_phone').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const liveStreams = pgTable('live_streams', {
  id: text('id').primaryKey(),
  hostUid: text('host_uid').notNull(),
  hostHandle: text('host_handle').notNull(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  lotTitle: text('lot_title').notNull(),
  coverImage: text('cover_image').notNull(),
  startingBid: doublePrecision('starting_bid').notNull(),
  currentBid: doublePrecision('current_bid').notNull(),
  bidCount: integer('bid_count').notNull().default(0),
  highestBidderUid: text('highest_bidder_uid'),
  highestBidderHandle: text('highest_bidder_handle'),
  baseViewerCount: integer('base_viewer_count').notNull().default(1),
  status: text('status').notNull().default('live'),
  isCurated: boolean('is_curated').notNull().default(false),
  lotEndsAtMs: bigint('lot_ends_at_ms', { mode: 'number' }).notNull(),
  createdAtMs: bigint('created_at_ms', { mode: 'number' }).notNull(),
});

export const streamBids = pgTable('stream_bids', {
  id: text('id').primaryKey(),
  streamId: text('stream_id')
    .notNull()
    .references(() => liveStreams.id, { onDelete: 'cascade' }),
  bidderUid: text('bidder_uid').notNull(),
  bidderHandle: text('bidder_handle').notNull(),
  amount: doublePrecision('amount').notNull(),
  createdAtMs: bigint('created_at_ms', { mode: 'number' }).notNull(),
});

export const streamMessages = pgTable('stream_messages', {
  id: text('id').primaryKey(),
  streamId: text('stream_id')
    .notNull()
    .references(() => liveStreams.id, { onDelete: 'cascade' }),
  senderUid: text('sender_uid').notNull(),
  senderHandle: text('sender_handle').notNull(),
  text: text('text').notNull(),
  kind: text('kind').notNull().default('chat'),
  createdAtMs: bigint('created_at_ms', { mode: 'number' }).notNull(),
});

export const listings = pgTable('listings', {
  id: text('id').primaryKey(),
  sellerUid: text('seller_uid').notNull(),
  sellerHandle: text('seller_handle').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  category: text('category').notNull(),
  condition: text('condition').notNull(),
  price: doublePrecision('price').notNull(),
  stock: integer('stock').notNull().default(1),
  imageUrl: text('image_url').notNull(),
  status: text('status').notNull().default('active'),
  isCurated: boolean('is_curated').notNull().default(false),
  createdAtMs: bigint('created_at_ms', { mode: 'number' }).notNull(),
});

export const cartItems = pgTable('cart_items', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  listingId: text('listing_id').notNull(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  sellerHandle: text('seller_handle').notNull(),
  imageUrl: text('image_url').notNull(),
  price: doublePrecision('price').notNull(),
  quantity: integer('quantity').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  buyerName: text('buyer_name').notNull(),
  shippingAddress: text('shipping_address').notNull(),
  shippingPhone: text('shipping_phone').notNull(),
  paymentMethod: text('payment_method').notNull(),
  couponCode: text('coupon_code'),
  discountAmount: doublePrecision('discount_amount').notNull().default(0),
  shippingAmount: doublePrecision('shipping_amount').notNull().default(0),
  totalAmount: doublePrecision('total_amount').notNull(),
  itemCount: integer('item_count').notNull(),
  summaryTitle: text('summary_title').notNull(),
  primaryImageUrl: text('primary_image_url').notNull(),
  status: text('status').notNull().default('confirmed'),
  createdAtMs: bigint('created_at_ms', { mode: 'number' }).notNull(),
});

export const walletTransactions = pgTable('wallet_transactions', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  amount: doublePrecision('amount').notNull(),
  description: text('description').notNull(),
  referenceId: text('reference_id'),
  createdAtMs: bigint('created_at_ms', { mode: 'number' }).notNull(),
});

export const notifications = pgTable('notifications', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  kind: text('kind').notNull(),
  read: boolean('read').notNull().default(false),
  createdAtMs: bigint('created_at_ms', { mode: 'number' }).notNull(),
});

export const giftCardRedemptions = pgTable(
  'gift_card_redemptions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    amount: doublePrecision('amount').notNull(),
    redeemedAt: timestamp('redeemed_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('gift_card_user_code_idx').on(table.userId, table.code)],
);

export const supportTickets = pgTable('support_tickets', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),
  subject: text('subject').notNull(),
  details: text('details').notNull(),
  status: text('status').notNull().default('open'),
  createdAtMs: bigint('created_at_ms', { mode: 'number' }).notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  cartItems: many(cartItems),
  orders: many(orders),
  walletTransactions: many(walletTransactions),
  notifications: many(notifications),
  giftCardRedemptions: many(giftCardRedemptions),
  supportTickets: many(supportTickets),
}));

export const liveStreamsRelations = relations(liveStreams, ({ many }) => ({
  bids: many(streamBids),
  messages: many(streamMessages),
}));

export const streamBidsRelations = relations(streamBids, ({ one }) => ({
  stream: one(liveStreams, {
    fields: [streamBids.streamId],
    references: [liveStreams.id],
  }),
}));

export const streamMessagesRelations = relations(streamMessages, ({ one }) => ({
  stream: one(liveStreams, {
    fields: [streamMessages.streamId],
    references: [liveStreams.id],
  }),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  user: one(users, {
    fields: [cartItems.userId],
    references: [users.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
}));

export const walletTransactionsRelations = relations(walletTransactions, ({ one }) => ({
  user: one(users, {
    fields: [walletTransactions.userId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

export const giftCardRedemptionsRelations = relations(giftCardRedemptions, ({ one }) => ({
  user: one(users, {
    fields: [giftCardRedemptions.userId],
    references: [users.id],
  }),
}));

export const supportTicketsRelations = relations(supportTickets, ({ one }) => ({
  user: one(users, {
    fields: [supportTickets.userId],
    references: [users.id],
  }),
}));
