import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import { optionalAuth, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  addLiveMessageInDb,
  advanceLiveLotInDb,
  cancelOrderForUser,
  createListingRow,
  createLiveStreamRow,
  createNotificationForUser,
  createOrderAtomic,
  createSupportTicketRow,
  deleteListingForSeller,
  depositWalletForUser,
  endLiveStreamInDb,
  getLiveStreamWithMessages,
  getOrCreateUser,
  getUserBootstrapData,
  listActiveListings,
  listLiveStreamsWithMessages,
  listRedeemedGiftCardsForUser,
  listSupportTicketsForUser,
  lookupCoupon,
  markAllNotificationsReadForUser,
  placeLiveBidInDb,
  redeemGiftCardAtomic,
  removeCartItemForUser,
  updateCartItemQtyForUser,
  updateListingStatusForSeller,
  updateUserProfile,
  upsertCartItemForUser,
} from './src/db/queries.ts';
import { LiveRealtimeHub } from './server/liveHub.ts';

const ALLOWED_CATEGORIES = new Set([
  'Trading Cards',
  'Sneakers',
  'Electronics',
  'Fashion',
  'Watches',
  'Collectibles',
]);

const ALLOWED_CONDITIONS = new Set(['Mint', 'New', 'Pre-Owned']);

function sanitizeHandle(raw: unknown): string {
  const s = typeof raw === 'string' ? raw : '';
  const cleaned = s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return cleaned.length >= 2 ? cleaned : 'shopon_member';
}

function isSafeImageUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > 400) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatStreamDto(
  row: NonNullable<Awaited<ReturnType<typeof getLiveStreamWithMessages>>>,
  hub: LiveRealtimeHub,
) {
  return {
    id: row.id,
    hostId: row.hostUid,
    hostHandle: row.hostHandle,
    title: row.title,
    category: row.category,
    lotTitle: row.lotTitle,
    coverImage: row.coverImage,
    startingBid: row.startingBid,
    currentBid: row.currentBid,
    bidCount: row.bidCount,
    highestBidderId: row.highestBidderUid || undefined,
    highestBidderHandle: row.highestBidderHandle || undefined,
    viewerCount: row.baseViewerCount + hub.getRoomSubscriberCount(row.id),
    status: row.status === 'ended' ? ('ended' as const) : ('live' as const),
    isCurated: row.isCurated,
    lotEndsAtMs: row.lotEndsAtMs,
    createdAtMs: row.createdAtMs,
    messages: row.messages.map((m) => ({
      id: m.id,
      streamId: m.streamId,
      senderId: m.senderUid,
      senderHandle: m.senderHandle,
      text: m.text,
      kind: (m.kind === 'bid' || m.kind === 'system' ? m.kind : 'chat') as 'chat' | 'bid' | 'system',
      createdAtMs: m.createdAtMs,
    })),
  };
}

function formatListingDto(row: Awaited<ReturnType<typeof listActiveListings>>[number]) {
  return {
    id: row.id,
    sellerId: row.sellerUid,
    sellerHandle: row.sellerHandle,
    title: row.title,
    description: row.description,
    category: row.category,
    condition: row.condition,
    price: row.price,
    stock: row.stock,
    imageUrl: row.imageUrl,
    status: row.status as 'active' | 'sold' | 'archived',
    visibility: 'public' as const,
    isCurated: row.isCurated,
    createdAtMs: row.createdAtMs,
  };
}

function formatProfileDto(row: Awaited<ReturnType<typeof getOrCreateUser>>) {
  return {
    uid: row.uid,
    email: row.email,
    displayName: row.displayName,
    handle: row.handle,
    walletBalance: row.walletBalance,
    shippingName: row.shippingName,
    shippingAddress: row.shippingAddress,
    shippingPhone: row.shippingPhone,
  };
}

async function resolveCallerUser(req: AuthRequest) {
  const decoded = req.user!;
  return getOrCreateUser({
    uid: decoded.uid,
    email: decoded.email || `${decoded.uid}@shopon.app`,
    displayName: typeof decoded.name === 'string' ? decoded.name : null,
  });
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const hub = new LiveRealtimeHub();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // --- Health (no eager DB probe) ---
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'shopon-live-postgresql',
      serverTimeMs: Date.now(),
    });
  });

  // --- Authenticated User Bootstrap & Profile ---
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const [bootstrap, redeemedCodes] = await Promise.all([
        getUserBootstrapData(userRow.id),
        listRedeemedGiftCardsForUser(userRow.id),
      ]);

      res.json({
        profile: formatProfileDto(userRow),
        cart: bootstrap.cartRows.map((c) => ({
          id: c.id,
          userId: userRow.uid,
          listingId: c.listingId,
          title: c.title,
          category: c.category,
          sellerHandle: c.sellerHandle,
          imageUrl: c.imageUrl,
          price: c.price,
          quantity: c.quantity,
        })),
        orders: bootstrap.orderRows.map((o) => ({
          id: o.id,
          buyerId: userRow.uid,
          buyerName: o.buyerName,
          shippingAddress: o.shippingAddress,
          shippingPhone: o.shippingPhone,
          paymentMethod: o.paymentMethod,
          totalAmount: o.totalAmount,
          itemCount: o.itemCount,
          summaryTitle: o.summaryTitle,
          primaryImageUrl: o.primaryImageUrl,
          status: o.status,
          createdAtMs: o.createdAtMs,
        })),
        transactions: bootstrap.txRows.map((t) => ({
          id: t.id,
          userId: userRow.uid,
          type: t.type,
          amount: t.amount,
          description: t.description,
          referenceId: t.referenceId || undefined,
          createdAtMs: t.createdAtMs,
        })),
        notifications: bootstrap.notifRows.map((n) => ({
          id: n.id,
          userId: userRow.uid,
          title: n.title,
          body: n.body,
          kind: n.kind,
          read: n.read,
          createdAtMs: n.createdAtMs,
        })),
        redeemedGiftCards: redeemedCodes,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load account data.';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/me/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const body = req.body as Record<string, unknown>;
      const updated = await updateUserProfile(userRow.uid, {
        displayName: typeof body.displayName === 'string' ? body.displayName : userRow.displayName,
        handle: typeof body.handle === 'string' ? body.handle : userRow.handle,
        shippingName: typeof body.shippingName === 'string' ? body.shippingName : '',
        shippingAddress: typeof body.shippingAddress === 'string' ? body.shippingAddress : '',
        shippingPhone: typeof body.shippingPhone === 'string' ? body.shippingPhone : '',
      });
      if (!updated) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      res.json({ profile: formatProfileDto(updated) });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile.';
      res.status(500).json({ error: message });
    }
  });

  // --- Wallet ---
  app.post('/api/wallet/deposit', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const body = req.body as Record<string, unknown>;
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount < 5 || amount > 5000) {
        res.status(400).json({ error: 'Deposit amount must be between $5 and $5,000.' });
        return;
      }
      const description = typeof body.description === 'string' ? body.description : undefined;
      const result = await depositWalletForUser(userRow.id, amount, description);
      res.json({
        profile: formatProfileDto(result.user),
        transaction: {
          id: result.transaction.id,
          userId: userRow.uid,
          type: result.transaction.type,
          amount: result.transaction.amount,
          description: result.transaction.description,
          referenceId: result.transaction.referenceId || undefined,
          createdAtMs: result.transaction.createdAtMs,
        },
        notification: {
          id: result.notification.id,
          userId: userRow.uid,
          title: result.notification.title,
          body: result.notification.body,
          kind: result.notification.kind,
          read: result.notification.read,
          createdAtMs: result.notification.createdAtMs,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to credit wallet.';
      res.status(500).json({ error: message });
    }
  });

  // --- Live Streams & Real-Time Auction API ---
  app.get('/api/streams', async (_req, res) => {
    try {
      const rows = await listLiveStreamsWithMessages();
      res.json({
        streams: rows.map((r) => formatStreamDto(r, hub)),
        serverTimeMs: Date.now(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load live streams.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/streams/:streamId', async (req, res) => {
    const streamId = String(req.params.streamId || '');
    if (!hub.isValidId(streamId)) {
      res.status(400).json({ error: 'Invalid stream ID.' });
      return;
    }
    try {
      const room = await getLiveStreamWithMessages(streamId);
      if (!room) {
        res.status(404).json({ error: 'Live show not found.' });
        return;
      }
      res.json({ stream: formatStreamDto(room, hub), serverTimeMs: Date.now() });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load live show.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/streams', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const body = req.body as Record<string, unknown>;
      const id =
        typeof body.id === 'string' && hub.isValidId(body.id)
          ? body.id
          : `show_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
      const lotTitle = typeof body.lotTitle === 'string' ? body.lotTitle.trim().slice(0, 120) : '';
      const category = typeof body.category === 'string' ? body.category : '';
      const startingBid = Number(body.startingBid);
      const hostHandle = sanitizeHandle(body.hostHandle || userRow.handle);
      const coverImage = body.coverImage;

      if (title.length < 2 || lotTitle.length < 2) {
        res.status(400).json({ error: 'Show title and opening lot title are required.' });
        return;
      }
      if (!ALLOWED_CATEGORIES.has(category)) {
        res.status(400).json({ error: 'Invalid live show category.' });
        return;
      }
      if (!Number.isFinite(startingBid) || startingBid < 1 || startingBid > 100000) {
        res.status(400).json({ error: 'Starting bid must be between $1 and $100,000.' });
        return;
      }
      if (!isSafeImageUrl(coverImage)) {
        res.status(400).json({ error: 'Invalid cover image URL.' });
        return;
      }

      const created = await createLiveStreamRow({
        id,
        hostUid: userRow.uid,
        hostHandle,
        title,
        category,
        lotTitle,
        coverImage,
        startingBid: Math.round(startingBid * 100) / 100,
      });

      const dto = formatStreamDto(created, hub);
      hub.broadcastAll({ type: 'stream:created', stream: dto });
      res.status(201).json({ stream: dto });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to start live show.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/streams/:streamId/bids', optionalAuth, async (req: AuthRequest, res) => {
    const streamId = String(req.params.streamId || '');
    if (!hub.isValidId(streamId)) {
      res.status(400).json({ error: 'Invalid stream ID.' });
      return;
    }
    try {
      const body = req.body as Record<string, unknown>;
      const amount = Number(body.amount);
      const bidderUid = req.user?.uid || 'guest_bidder';
      const bidderHandle = sanitizeHandle(
        body.bidderHandle || req.user?.email?.split('@')[0] || 'guest_bidder',
      );

      const result = await placeLiveBidInDb({
        streamId,
        bidderUid,
        bidderHandle,
        amount,
      });

      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }

      const streamDto = formatStreamDto(result.stream, hub);
      const messageDto = {
        id: result.message.id,
        streamId: result.message.streamId,
        senderId: result.message.senderUid,
        senderHandle: result.message.senderHandle,
        text: result.message.text,
        kind: 'bid' as const,
        createdAtMs: result.message.createdAtMs,
      };

      hub.broadcastAll({
        type: 'bid:placed',
        stream: streamDto,
        message: messageDto,
        serverTimeMs: Date.now(),
      });

      res.json({ ok: true, stream: streamDto, message: messageDto });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to place live bid.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/streams/:streamId/messages', optionalAuth, async (req: AuthRequest, res) => {
    const streamId = String(req.params.streamId || '');
    if (!hub.isValidId(streamId)) {
      res.status(400).json({ error: 'Invalid stream ID.' });
      return;
    }
    try {
      const body = req.body as Record<string, unknown>;
      const text = typeof body.text === 'string' ? body.text : '';
      const requestedKind = body.kind === 'system' && req.user ? 'system' : 'chat';
      const senderUid = req.user?.uid || 'guest_shopper';
      const senderHandle = sanitizeHandle(
        body.senderHandle || req.user?.email?.split('@')[0] || 'guest_shopper',
      );

      const result = await addLiveMessageInDb({
        streamId,
        senderUid,
        senderHandle,
        text,
        kind: requestedKind,
      });

      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }

      const messageDto = {
        id: result.message.id,
        streamId: result.message.streamId,
        senderId: result.message.senderUid,
        senderHandle: result.message.senderHandle,
        text: result.message.text,
        kind: (result.message.kind === 'system' ? 'system' : 'chat') as 'chat' | 'system',
        createdAtMs: result.message.createdAtMs,
      };

      hub.broadcastToRoom(streamId, {
        type: 'chat:message',
        streamId,
        message: messageDto,
      });

      res.status(201).json({ ok: true, message: messageDto });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to post chat message.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/streams/:streamId/next-lot', requireAuth, async (req: AuthRequest, res) => {
    const streamId = String(req.params.streamId || '');
    if (!hub.isValidId(streamId)) {
      res.status(400).json({ error: 'Invalid stream ID.' });
      return;
    }
    try {
      const body = req.body as Record<string, unknown>;
      const lotTitle = typeof body.lotTitle === 'string' ? body.lotTitle.trim() : '';
      const startingBid = Number(body.startingBid);
      if (lotTitle.length < 2 || !Number.isFinite(startingBid) || startingBid < 1) {
        res.status(400).json({ error: 'Valid lot title and starting bid are required.' });
        return;
      }

      const result = await advanceLiveLotInDb({
        streamId,
        hostUid: req.user!.uid,
        lotTitle,
        startingBid,
      });
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }

      const streamDto = formatStreamDto(result.stream, hub);
      const messageDto = {
        id: result.message.id,
        streamId: result.message.streamId,
        senderId: result.message.senderUid,
        senderHandle: result.message.senderHandle,
        text: result.message.text,
        kind: 'system' as const,
        createdAtMs: result.message.createdAtMs,
      };

      hub.broadcastAll({
        type: 'lot:updated',
        stream: streamDto,
        message: messageDto,
        serverTimeMs: Date.now(),
      });
      res.json({ stream: streamDto });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to advance lot.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/streams/:streamId/end', requireAuth, async (req: AuthRequest, res) => {
    const streamId = String(req.params.streamId || '');
    if (!hub.isValidId(streamId)) {
      res.status(400).json({ error: 'Invalid stream ID.' });
      return;
    }
    try {
      const result = await endLiveStreamInDb(streamId, req.user!.uid);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      hub.broadcastAll({ type: 'stream:ended', streamId });
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to end live show.';
      res.status(500).json({ error: message });
    }
  });

  // --- Pinned Drops / Listings ---
  app.get('/api/listings', async (_req, res) => {
    try {
      const rows = await listActiveListings();
      res.json({ listings: rows.map(formatListingDto) });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load listings.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/listings', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const body = req.body as Record<string, unknown>;
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
      const description = typeof body.description === 'string' ? body.description.trim().slice(0, 600) : '';
      const category = typeof body.category === 'string' ? body.category : '';
      const condition = typeof body.condition === 'string' ? body.condition : '';
      const price = Number(body.price);
      const stock = Math.floor(Number(body.stock));
      const imageUrl = body.imageUrl;

      if (title.length < 2) {
        res.status(400).json({ error: 'Listing title is required.' });
        return;
      }
      if (!ALLOWED_CATEGORIES.has(category)) {
        res.status(400).json({ error: 'Invalid category.' });
        return;
      }
      if (!ALLOWED_CONDITIONS.has(condition)) {
        res.status(400).json({ error: 'Invalid condition.' });
        return;
      }
      if (!Number.isFinite(price) || price < 1 || price > 100000) {
        res.status(400).json({ error: 'Price must be between $1 and $100,000.' });
        return;
      }
      if (!Number.isFinite(stock) || stock < 1 || stock > 1000) {
        res.status(400).json({ error: 'Stock must be between 1 and 1,000.' });
        return;
      }
      if (!isSafeImageUrl(imageUrl)) {
        res.status(400).json({ error: 'Invalid image URL.' });
        return;
      }

      const created = await createListingRow({
        sellerUid: userRow.uid,
        sellerHandle: userRow.handle,
        title,
        description,
        category,
        condition,
        price: Math.round(price * 100) / 100,
        stock,
        imageUrl,
      });

      const notif = await createNotificationForUser(userRow.id, {
        title: 'Pinned Drop Published',
        body: `"${created.title}" is now pinned for $${created.price}.`,
        kind: 'live',
      });

      res.status(201).json({
        listing: formatListingDto(created),
        notification: {
          id: notif.id,
          userId: userRow.uid,
          title: notif.title,
          body: notif.body,
          kind: notif.kind,
          read: notif.read,
          createdAtMs: notif.createdAtMs,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create listing.';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/listings/:listingId/status', requireAuth, async (req: AuthRequest, res) => {
    const listingId = String(req.params.listingId || '');
    if (!hub.isValidId(listingId)) {
      res.status(400).json({ error: 'Invalid listing ID.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const status = body.status;
    if (status !== 'active' && status !== 'sold' && status !== 'archived') {
      res.status(400).json({ error: 'Invalid listing status.' });
      return;
    }
    try {
      const updated = await updateListingStatusForSeller(listingId, req.user!.uid, status);
      if (!updated) {
        res.status(404).json({ error: 'Listing not found or unauthorized.' });
        return;
      }
      res.json({ listing: formatListingDto(updated) });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update listing.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/listings/:listingId', requireAuth, async (req: AuthRequest, res) => {
    const listingId = String(req.params.listingId || '');
    if (!hub.isValidId(listingId)) {
      res.status(400).json({ error: 'Invalid listing ID.' });
      return;
    }
    try {
      const ok = await deleteListingForSeller(listingId, req.user!.uid);
      if (!ok) {
        res.status(404).json({ error: 'Listing not found or unauthorized.' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete listing.';
      res.status(500).json({ error: message });
    }
  });

  // --- Cart ---
  app.post('/api/cart/items', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const body = req.body as Record<string, unknown>;
      const listingId = typeof body.listingId === 'string' && hub.isValidId(body.listingId) ? body.listingId : '';
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
      const category = typeof body.category === 'string' ? body.category : '';
      const sellerHandle = sanitizeHandle(body.sellerHandle);
      const imageUrl = body.imageUrl;
      const price = Number(body.price);

      if (!listingId || title.length < 2 || !ALLOWED_CATEGORIES.has(category)) {
        res.status(400).json({ error: 'Invalid cart item payload.' });
        return;
      }
      if (!Number.isFinite(price) || price < 0.5 || price > 100000 || !isSafeImageUrl(imageUrl)) {
        res.status(400).json({ error: 'Invalid cart item price or image.' });
        return;
      }

      const item = await upsertCartItemForUser(userRow.id, {
        listingId,
        title,
        category,
        sellerHandle,
        imageUrl,
        price: Math.round(price * 100) / 100,
      });

      res.status(201).json({
        item: {
          id: item.id,
          userId: userRow.uid,
          listingId: item.listingId,
          title: item.title,
          category: item.category,
          sellerHandle: item.sellerHandle,
          imageUrl: item.imageUrl,
          price: item.price,
          quantity: item.quantity,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update cart.';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/cart/items/:itemId', requireAuth, async (req: AuthRequest, res) => {
    const itemId = String(req.params.itemId || '');
    if (!hub.isValidId(itemId)) {
      res.status(400).json({ error: 'Invalid cart item ID.' });
      return;
    }
    const delta = Math.trunc(Number((req.body as Record<string, unknown>).delta));
    if (!Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 99) {
      res.status(400).json({ error: 'Invalid quantity change.' });
      return;
    }
    try {
      const userRow = await resolveCallerUser(req);
      const result = await updateCartItemQtyForUser(userRow.id, itemId, delta);
      if (!result) {
        res.status(404).json({ error: 'Cart item not found.' });
        return;
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update cart item.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/cart/items/:itemId', requireAuth, async (req: AuthRequest, res) => {
    const itemId = String(req.params.itemId || '');
    if (!hub.isValidId(itemId)) {
      res.status(400).json({ error: 'Invalid cart item ID.' });
      return;
    }
    try {
      const userRow = await resolveCallerUser(req);
      await removeCartItemForUser(userRow.id, itemId);
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to remove cart item.';
      res.status(500).json({ error: message });
    }
  });

  // --- Orders & Pricing ---
  app.post('/api/coupons/validate', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const rawCode = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    const subtotal = Number(body.subtotal);
    if (!Number.isFinite(subtotal) || subtotal < 0) {
      res.status(400).json({ error: 'Valid subtotal is required.' });
      return;
    }
    const coupon = lookupCoupon(rawCode);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon code not found. Try SHOPON10, FREESHIP, or FIRSTWIN15.' });
      return;
    }
    if (subtotal < coupon.minSubtotal) {
      res.status(400).json({
        error: `${coupon.code} requires a minimum subtotal of $${coupon.minSubtotal}.`,
      });
      return;
    }
    const baseShipping = subtotal >= 75 || subtotal === 0 ? 0 : 7.5;
    const shipping = coupon.freeShipping ? 0 : baseShipping;
    const discount = Math.min(coupon.discountAmount, subtotal);
    const total = Math.max(0.5, Math.round((subtotal - discount + shipping) * 100) / 100);
    res.json({
      valid: true,
      code: coupon.code,
      label: coupon.label,
      discount,
      shipping,
      total,
    });
  });

  app.post('/api/orders/quote', requireAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const items = Array.isArray(body.items) ? body.items : [];
    const couponCode = typeof body.couponCode === 'string' ? body.couponCode.trim().toUpperCase() : '';
    if (items.length === 0 || items.length > 50) {
      res.status(400).json({ error: 'Cart must contain between 1 and 50 items.' });
      return;
    }

    let subtotal = 0;
    let itemCount = 0;
    for (const raw of items) {
      const item = raw as Record<string, unknown>;
      const price = Number(item.price);
      const qty = Math.floor(Number(item.quantity));
      if (!Number.isFinite(price) || price < 0.5 || price > 100000 || !Number.isFinite(qty) || qty < 1 || qty > 99) {
        res.status(400).json({ error: 'Invalid cart item pricing or quantity.' });
        return;
      }
      subtotal += price * qty;
      itemCount += qty;
    }

    subtotal = Math.round(subtotal * 100) / 100;
    let shipping = subtotal >= 75 ? 0 : 7.5;
    let discount = 0;
    let appliedCoupon: string | null = null;

    if (couponCode) {
      const coupon = lookupCoupon(couponCode);
      if (coupon && subtotal >= coupon.minSubtotal) {
        discount = Math.min(coupon.discountAmount, subtotal);
        if (coupon.freeShipping) shipping = 0;
        appliedCoupon = coupon.code;
      }
    }

    const totalAmount = Math.max(0.5, Math.round((subtotal - discount + shipping) * 100) / 100);
    res.json({
      subtotal,
      discount,
      shipping,
      totalAmount,
      itemCount,
      appliedCoupon,
    });
  });

  app.post('/api/orders', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const body = req.body as Record<string, unknown>;
      const buyerName = typeof body.buyerName === 'string' ? body.buyerName.trim() : '';
      const shippingAddress = typeof body.shippingAddress === 'string' ? body.shippingAddress.trim() : '';
      const shippingPhone = typeof body.shippingPhone === 'string' ? body.shippingPhone.trim() : '';
      const paymentMethod =
        body.paymentMethod === 'card' || body.paymentMethod === 'cod' ? body.paymentMethod : 'wallet';
      const couponCode = typeof body.couponCode === 'string' ? body.couponCode.trim() : undefined;

      if (buyerName.length < 2 || shippingAddress.length < 4 || shippingPhone.length < 4) {
        res.status(400).json({ error: 'Recipient name, shipping address, and phone are required.' });
        return;
      }

      const result = await createOrderAtomic(userRow.id, {
        buyerName,
        shippingAddress,
        shippingPhone,
        paymentMethod,
        couponCode,
      });

      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }

      res.status(201).json({
        order: {
          id: result.order.id,
          buyerId: userRow.uid,
          buyerName: result.order.buyerName,
          shippingAddress: result.order.shippingAddress,
          shippingPhone: result.order.shippingPhone,
          paymentMethod: result.order.paymentMethod,
          totalAmount: result.order.totalAmount,
          itemCount: result.order.itemCount,
          summaryTitle: result.order.summaryTitle,
          primaryImageUrl: result.order.primaryImageUrl,
          status: result.order.status,
          createdAtMs: result.order.createdAtMs,
        },
        walletBalance: result.walletBalance,
        transaction: result.transaction
          ? {
              id: result.transaction.id,
              userId: userRow.uid,
              type: result.transaction.type,
              amount: result.transaction.amount,
              description: result.transaction.description,
              referenceId: result.transaction.referenceId || undefined,
              createdAtMs: result.transaction.createdAtMs,
            }
          : undefined,
        notification: {
          id: result.notification.id,
          userId: userRow.uid,
          title: result.notification.title,
          body: result.notification.body,
          kind: result.notification.kind,
          read: result.notification.read,
          createdAtMs: result.notification.createdAtMs,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to place order.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/orders/:orderId/cancel', requireAuth, async (req: AuthRequest, res) => {
    const orderId = String(req.params.orderId || '');
    if (!hub.isValidId(orderId)) {
      res.status(400).json({ error: 'Invalid order ID.' });
      return;
    }
    try {
      const userRow = await resolveCallerUser(req);
      const updated = await cancelOrderForUser(userRow.id, orderId);
      if (!updated) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to cancel order.';
      res.status(500).json({ error: message });
    }
  });

  // --- Notifications ---
  app.post('/api/notifications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const body = req.body as Record<string, unknown>;
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const msgBody = typeof body.body === 'string' ? body.body.trim() : '';
      const kind =
        body.kind === 'bid' || body.kind === 'live' || body.kind === 'wallet' ? body.kind : 'order';
      if (!title || !msgBody) {
        res.status(400).json({ error: 'Notification title and body are required.' });
        return;
      }
      const created = await createNotificationForUser(userRow.id, { title, body: msgBody, kind });
      res.status(201).json({
        notification: {
          id: created.id,
          userId: userRow.uid,
          title: created.title,
          body: created.body,
          kind: created.kind,
          read: created.read,
          createdAtMs: created.createdAtMs,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create notification.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      await markAllNotificationsReadForUser(userRow.id);
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update notifications.';
      res.status(500).json({ error: message });
    }
  });

  // --- Gift Cards (PostgreSQL Single-Use + Atomic Wallet Credit) ---
  app.get('/api/gift-cards/redeemed', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const codes = await listRedeemedGiftCardsForUser(userRow.id);
      res.json({ codes });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load redeemed gift cards.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/gift-cards/redeem', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const body = req.body as Record<string, unknown>;
      const code = typeof body.code === 'string' ? body.code : '';
      const result = await redeemGiftCardAtomic(userRow.id, code);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json({
        ok: true,
        code: result.code,
        value: result.value,
        walletBalance: result.walletBalance,
        transaction: {
          id: result.transaction.id,
          userId: userRow.uid,
          type: result.transaction.type,
          amount: result.transaction.amount,
          description: result.transaction.description,
          referenceId: result.transaction.referenceId || undefined,
          createdAtMs: result.transaction.createdAtMs,
        },
        notification: {
          id: result.notification.id,
          userId: userRow.uid,
          title: result.notification.title,
          body: result.notification.body,
          kind: result.notification.kind,
          read: result.notification.read,
          createdAtMs: result.notification.createdAtMs,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to redeem gift card.';
      res.status(500).json({ error: message });
    }
  });

  // --- Protected Support, User Reports & Tax Exemption Tickets ---
  app.get('/api/support/tickets', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const rows = await listSupportTicketsForUser(userRow.id);
      res.json({
        tickets: rows.map((t) => ({
          id: t.id,
          userId: userRow.uid,
          kind: t.kind,
          subject: t.subject,
          details: t.details,
          status: t.status,
          createdAtMs: t.createdAtMs,
        })),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load support tickets.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/support/tickets', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userRow = await resolveCallerUser(req);
      const body = req.body as Record<string, unknown>;
      const kind =
        body.kind === 'report' || body.kind === 'tax_exemption' ? body.kind : 'support';
      const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 140) : '';
      const details = typeof body.details === 'string' ? body.details.trim().slice(0, 800) : '';

      if (subject.length < 2 || details.length < 4) {
        res.status(400).json({ error: 'Subject and details are required.' });
        return;
      }

      const created = await createSupportTicketRow(userRow.id, { kind, subject, details });
      res.status(201).json({
        ticket: {
          id: created.id,
          userId: userRow.uid,
          kind: created.kind,
          subject: created.subject,
          details: created.details,
          status: created.status,
          createdAtMs: created.createdAtMs,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to submit ticket.';
      res.status(500).json({ error: message });
    }
  });

  // --- WebSocket Live Commerce Gateway (/ws/live) ---
  const wss = new WebSocketServer({
    server,
    path: '/ws/live',
    maxPayload: 16 * 1024,
  });

  wss.on('connection', (ws) => {
    hub.registerClient(ws);

    void listLiveStreamsWithMessages()
      .then((rows) => {
        hub.sendSafe(ws, {
          type: 'init',
          streams: rows.map((r) => formatStreamDto(r, hub)),
          serverTimeMs: Date.now(),
        });
      })
      .catch((err) => {
        console.error('WebSocket initial PostgreSQL load failed:', err);
      });

    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(raw.toString()) as { type?: string; streamId?: string };
        if (parsed.type === 'join' && typeof parsed.streamId === 'string' && hub.isValidId(parsed.streamId)) {
          const prevRoomId = hub.joinRoom(ws, parsed.streamId);
          void getLiveStreamWithMessages(parsed.streamId)
            .then((room) => {
              if (!room) return;
              const dto = formatStreamDto(room, hub);
              hub.sendSafe(ws, { type: 'room:state', stream: dto, serverTimeMs: Date.now() });
              hub.broadcastAll({
                type: 'presence:update',
                streamId: room.id,
                viewerCount: dto.viewerCount,
              });
            })
            .catch(() => {});
          if (prevRoomId) {
            void getLiveStreamWithMessages(prevRoomId)
              .then((prevRoom) => {
                if (!prevRoom) return;
                hub.broadcastAll({
                  type: 'presence:update',
                  streamId: prevRoom.id,
                  viewerCount: prevRoom.baseViewerCount + hub.getRoomSubscriberCount(prevRoom.id),
                });
              })
              .catch(() => {});
          }
        } else if (
          parsed.type === 'leave' &&
          typeof parsed.streamId === 'string' &&
          hub.isValidId(parsed.streamId)
        ) {
          hub.leaveRoom(ws, parsed.streamId);
          void getLiveStreamWithMessages(parsed.streamId)
            .then((room) => {
              if (!room) return;
              hub.broadcastAll({
                type: 'presence:update',
                streamId: room.id,
                viewerCount: room.baseViewerCount + hub.getRoomSubscriberCount(room.id),
              });
            })
            .catch(() => {});
        } else if (parsed.type === 'ping') {
          hub.sendSafe(ws, { type: 'pong', serverTimeMs: Date.now() });
        }
      } catch {
        // ignore malformed frames
      }
    });

    ws.on('close', () => {
      const leftStreamId = hub.removeClient(ws);
      if (leftStreamId) {
        void getLiveStreamWithMessages(leftStreamId)
          .then((room) => {
            if (!room) return;
            hub.broadcastAll({
              type: 'presence:update',
              streamId: room.id,
              viewerCount: room.baseViewerCount + hub.getRoomSubscriberCount(room.id),
            });
          })
          .catch(() => {});
      }
    });
  });

  // --- Vite Dev Middleware / Production Static Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ShopOn PostgreSQL full-stack live server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
