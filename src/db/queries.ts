import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import {
  cartItems,
  giftCardRedemptions,
  listings,
  liveStreams,
  notifications,
  orders,
  streamBids,
  streamMessages,
  supportTickets,
  users,
  walletTransactions,
} from './schema.ts';

export const GIFT_CARD_CATALOG: Record<string, number> = {
  SHOPON25: 25,
  WIN50: 50,
  GRAIL100: 100,
};

export const COUPON_CATALOG: Record<
  string,
  { code: string; discountAmount: number; minSubtotal: number; freeShipping: boolean; label: string }
> = {
  SHOPON10: {
    code: 'SHOPON10',
    discountAmount: 10,
    minSubtotal: 75,
    freeShipping: false,
    label: '$10 off orders $75+',
  },
  FREESHIP: {
    code: 'FREESHIP',
    discountAmount: 0,
    minSubtotal: 1,
    freeShipping: true,
    label: 'Free insured shipping',
  },
  FIRSTWIN15: {
    code: 'FIRSTWIN15',
    discountAmount: 15,
    minSubtotal: 40,
    freeShipping: false,
    label: '$15 off live auction win ($40+)',
  },
};

export function lookupCoupon(code: string) {
  const normalized = code.trim().toUpperCase();
  return Object.prototype.hasOwnProperty.call(COUPON_CATALOG, normalized)
    ? COUPON_CATALOG[normalized]
    : undefined;
}

export function lookupGiftCard(code: string) {
  const normalized = code.trim().toUpperCase();
  return Object.prototype.hasOwnProperty.call(GIFT_CARD_CATALOG, normalized)
    ? GIFT_CARD_CATALOG[normalized]
    : undefined;
}

function wrapDbError(context: string, error: unknown): never {
  console.error(`[PostgreSQL] ${context}:`, error);
  throw new Error('Database operation failed. Please try again later.', { cause: error });
}

function sanitizeHandle(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return cleaned.length >= 2 ? cleaned : 'shopon_member';
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

let seededPromise: Promise<void> | null = null;

export async function ensureCatalogSeeded(): Promise<void> {
  if (seededPromise) return seededPromise;
  seededPromise = (async () => {
    const now = Date.now();
    const seedStreams = [
      {
        id: 'stream_cardvault_live',
        hostUid: 'curated_cardvault',
        hostHandle: 'cardvault_live',
        title: '$1 Start! Grail Breaks Live — Wyvern Fury Collector Box',
        category: 'Trading Cards',
        lotTitle: 'Aetherion Cosmos Breaker Holo 1st Ed + 2 Sealed Packs',
        coverImage: '/src/assets/images/stream_grail_cards_1797416879293.jpg',
        startingBid: 1,
        currentBid: 42,
        bidCount: 14,
        highestBidderUid: 'curated_bidder_1',
        highestBidderHandle: 'mint_collector',
        baseViewerCount: 186,
        status: 'live',
        isCurated: true,
        lotEndsAtMs: now + 55_000,
        createdAtMs: now - 1000 * 60 * 18,
      },
      {
        id: 'stream_kicks_studio',
        hostUid: 'curated_kicks',
        hostHandle: 'kicks_vault',
        title: 'Deadstock Heat Drop — Sizes 8 to 12 Sudden Death',
        category: 'Sneakers',
        lotTitle: 'Crimson Suede Low Runner — Size 10 Deadstock OG Box',
        coverImage: '/src/assets/images/stream_sneaker_heat_1797416878655.jpg',
        startingBid: 25,
        currentBid: 165,
        bidCount: 19,
        highestBidderUid: 'curated_bidder_2',
        highestBidderHandle: 'sole_hunter',
        baseViewerCount: 124,
        status: 'live',
        isCurated: true,
        lotEndsAtMs: now + 60_000,
        createdAtMs: now - 1000 * 60 * 32,
      },
      {
        id: 'stream_audio_lab',
        hostUid: 'curated_audio',
        hostHandle: 'sonic_desk',
        title: 'Studio Gear & Wireless Audio Live Liquidation',
        category: 'Electronics',
        lotTitle: 'Reference Matte Black ANC Over-Ear Headphones (Sealed)',
        coverImage: '/src/assets/images/stream_audio_gear_1797416879839.jpg',
        startingBid: 15,
        currentBid: 98,
        bidCount: 11,
        highestBidderUid: 'curated_bidder_3',
        highestBidderHandle: 'wave_rider',
        baseViewerCount: 93,
        status: 'live',
        isCurated: true,
        lotEndsAtMs: now + 50_000,
        createdAtMs: now - 1000 * 60 * 44,
      },
      {
        id: 'stream_atelier_chroma',
        hostUid: 'curated_fashion',
        hostHandle: 'atelier_chroma',
        title: 'Authenticated Boutique Bags & Eyewear Showcase',
        category: 'Fashion',
        lotTitle: 'Structured Berry Calfskin Top-Handle Bag + Acetate Frames',
        coverImage: '/src/assets/images/product_designer_tote_1797416880529.jpg',
        startingBid: 50,
        currentBid: 240,
        bidCount: 9,
        highestBidderUid: 'curated_bidder_4',
        highestBidderHandle: 'claire_edits',
        baseViewerCount: 78,
        status: 'live',
        isCurated: true,
        lotEndsAtMs: now + 65_000,
        createdAtMs: now - 1000 * 60 * 55,
      },
      {
        id: 'stream_horology_club',
        hostUid: 'curated_horology',
        hostHandle: 'horology_club',
        title: 'Mechanical Chronographs & Collector Timepieces Live',
        category: 'Watches',
        lotTitle: 'Brushed Steel Mechanical Tachymeter Chronograph 40mm (Full Set)',
        coverImage: '/src/assets/images/product_vintage_watch_1797416879866.jpg',
        startingBid: 100,
        currentBid: 485,
        bidCount: 16,
        highestBidderUid: 'curated_bidder_5',
        highestBidderHandle: 'dial_hunter',
        baseViewerCount: 112,
        status: 'live',
        isCurated: true,
        lotEndsAtMs: now + 70_000,
        createdAtMs: now - 1000 * 60 * 24,
      },
      {
        id: 'stream_pixel_archive',
        hostUid: 'curated_retro',
        hostHandle: 'pixel_archive',
        title: 'Mint Retro Handhelds & Boxed Classics Live Auction',
        category: 'Collectibles',
        lotTitle: 'Atomic Purple Handheld Console + Complete-in-Box Adventure',
        coverImage: '/src/assets/images/product_retro_console_1797416881219.jpg',
        startingBid: 20,
        currentBid: 155,
        bidCount: 13,
        highestBidderUid: 'curated_bidder_6',
        highestBidderHandle: 'cart_keeper',
        baseViewerCount: 141,
        status: 'live',
        isCurated: true,
        lotEndsAtMs: now + 55_000,
        createdAtMs: now - 1000 * 60 * 36,
      },
    ];

    const seedMessages = [
      {
        id: 'm_cv_1',
        streamId: 'stream_cardvault_live',
        senderUid: 'curated_cardvault',
        senderHandle: 'cardvault_live',
        text: 'Welcome in everyone! Next rip starts at $1 — cosmic foil guaranteed in this box.',
        kind: 'system',
        createdAtMs: now - 1000 * 60 * 5,
      },
      {
        id: 'm_cv_2',
        streamId: 'stream_cardvault_live',
        senderUid: 'viewer_1',
        senderHandle: 'mint_collector',
        text: 'The centering on that Aetherion holo looks super clean!',
        kind: 'chat',
        createdAtMs: now - 1000 * 60 * 2,
      },
      {
        id: 'm_ks_1',
        streamId: 'stream_kicks_studio',
        senderUid: 'curated_kicks',
        senderHandle: 'kicks_vault',
        text: 'All pairs authenticated in-house. Sudden death 15s timer on this size 10!',
        kind: 'system',
        createdAtMs: now - 1000 * 60 * 4,
      },
      {
        id: 'm_al_1',
        streamId: 'stream_audio_lab',
        senderUid: 'curated_audio',
        senderHandle: 'sonic_desk',
        text: 'Factory sealed studio cans up now — free insured shipping on orders over $75.',
        kind: 'system',
        createdAtMs: now - 1000 * 60 * 3,
      },
      {
        id: 'm_ac_1',
        streamId: 'stream_atelier_chroma',
        senderUid: 'curated_fashion',
        senderHandle: 'atelier_chroma',
        text: 'Showing full stitching & hardware close-up before bidding closes!',
        kind: 'system',
        createdAtMs: now - 1000 * 60 * 3,
      },
      {
        id: 'm_hc_1',
        streamId: 'stream_horology_club',
        senderUid: 'curated_horology',
        senderHandle: 'horology_club',
        text: 'Timegrapher tested live on stream — running +1s/day with full box & papers.',
        kind: 'system',
        createdAtMs: now - 1000 * 60 * 3,
      },
      {
        id: 'm_pa_1',
        streamId: 'stream_pixel_archive',
        senderUid: 'curated_retro',
        senderHandle: 'pixel_archive',
        text: 'Booting the cartridge live on camera so you can see the save battery working!',
        kind: 'system',
        createdAtMs: now - 1000 * 60 * 2,
      },
    ];

    const seedListings = [
      {
        id: 'listing_wyvern_holo_set',
        sellerUid: 'curated_cardvault',
        sellerHandle: 'cardvault_live',
        title: 'Wyvern Fury 5-Card Foil Dragon Set + 2 Booster Packs',
        description:
          'Fresh pack-pulled holographic dragon set sleeved immediately in magnetic protectors alongside two factory-sealed 15-card booster packs.',
        category: 'Trading Cards',
        condition: 'Mint',
        price: 89,
        stock: 4,
        imageUrl: '/src/assets/images/stream_grail_cards_1797416879293.jpg',
        status: 'active',
        isCurated: true,
        createdAtMs: now - 1000 * 60 * 60 * 2,
      },
      {
        id: 'listing_crimson_runner_10',
        sellerUid: 'curated_kicks',
        sellerHandle: 'kicks_vault',
        title: 'Heritage Crimson Suede & Mesh Low Runner (US 10)',
        description:
          'Authenticated unworn pair with brushed crimson suede overlays, breathable white mesh toe box, and original box with spare laces.',
        category: 'Sneakers',
        condition: 'New',
        price: 185,
        stock: 3,
        imageUrl: '/src/assets/images/stream_sneaker_heat_1797416878655.jpg',
        status: 'active',
        isCurated: true,
        createdAtMs: now - 1000 * 60 * 60 * 5,
      },
      {
        id: 'listing_studio_anc_headphones',
        sellerUid: 'curated_audio',
        sellerHandle: 'sonic_desk',
        title: 'Monolith Matte Black Wireless Studio Headphones',
        description:
          '40-hour battery life, adaptive noise cancellation, low-latency USB-C audio mode, and plush memory-foam earcups in sealed retail packaging.',
        category: 'Electronics',
        condition: 'New',
        price: 149,
        stock: 7,
        imageUrl: '/src/assets/images/stream_audio_gear_1797416879839.jpg',
        status: 'active',
        isCurated: true,
        createdAtMs: now - 1000 * 60 * 60 * 8,
      },
      {
        id: 'listing_midnight_chronograph',
        sellerUid: 'curated_horology',
        sellerHandle: 'horology_club',
        title: 'Brushed Steel Mechanical Tachymeter Chronograph 40mm',
        description:
          'Sapphire crystal, sunburst midnight-blue tri-compax dial, solid-link stainless bracelet, full box and authentication certificate.',
        category: 'Watches',
        condition: 'Mint',
        price: 620,
        stock: 2,
        imageUrl: '/src/assets/images/product_vintage_watch_1797416879866.jpg',
        status: 'active',
        isCurated: true,
        createdAtMs: now - 1000 * 60 * 60 * 11,
      },
      {
        id: 'listing_berry_structured_bag',
        sellerUid: 'curated_fashion',
        sellerHandle: 'atelier_chroma',
        title: 'Structured Berry Pebble-Leather Handbag & Tortoise Frames',
        description:
          'Paired boutique set featuring brushed gold turn-lock hardware, tonal topstitching, and polarized tortoiseshell acetate sunglasses.',
        category: 'Fashion',
        condition: 'New',
        price: 295,
        stock: 3,
        imageUrl: '/src/assets/images/product_designer_tote_1797416880529.jpg',
        status: 'active',
        isCurated: true,
        createdAtMs: now - 1000 * 60 * 60 * 14,
      },
      {
        id: 'listing_atomic_purple_bundle',
        sellerUid: 'curated_retro',
        sellerHandle: 'pixel_archive',
        title: 'Atomic Purple Handheld Console + Complete-in-Box Adventure',
        description:
          'Collector-grade tested handheld with crisp scratch-free lens and complete boxed cartridge with manual and tray.',
        category: 'Collectibles',
        condition: 'Pre-Owned',
        price: 215,
        stock: 2,
        imageUrl: '/src/assets/images/product_retro_console_1797416881219.jpg',
        status: 'active',
        isCurated: true,
        createdAtMs: now - 1000 * 60 * 60 * 19,
      },
    ];

    try {
      await db.insert(liveStreams).values(seedStreams).onConflictDoNothing();
      await db.insert(streamMessages).values(seedMessages).onConflictDoNothing();
      await db.insert(listings).values(seedListings).onConflictDoNothing();
    } catch (error) {
      seededPromise = null;
      wrapDbError('ensureCatalogSeeded', error);
    }
  })();
  return seededPromise;
}

// --- Users & Profile ---

export async function getOrCreateUser(input: {
  uid: string;
  email: string;
  displayName?: string | null;
}) {
  try {
    const email = input.email || `${input.uid}@shopon.app`;
    const fallbackName = (input.displayName || email.split('@')[0] || 'ShopOn Member').slice(0, 80);
    const fallbackHandle = sanitizeHandle(email.split('@')[0] || fallbackName);

    const existing = await db.select().from(users).where(eq(users.uid, input.uid)).limit(1);
    if (existing.length > 0) {
      if (existing[0].email !== email) {
        const updated = await db
          .update(users)
          .set({ email, updatedAt: new Date() })
          .where(eq(users.id, existing[0].id))
          .returning();
        return updated[0];
      }
      return existing[0];
    }

    const inserted = await db
      .insert(users)
      .values({
        uid: input.uid,
        email,
        displayName: fallbackName,
        handle: fallbackHandle,
        walletBalance: 250,
        shippingName: fallbackName,
        shippingAddress: '',
        shippingPhone: '',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();

    const userRow = inserted[0];
    const now = Date.now();
    await db
      .insert(walletTransactions)
      .values({
        id: `tx_welcome_${userRow.id}`,
        userId: userRow.id,
        type: 'deposit',
        amount: 250,
        description: 'Welcome ShopOn Wallet starter credit',
        referenceId: `welcome_${userRow.id}`,
        createdAtMs: now,
      })
      .onConflictDoNothing();

    await db
      .insert(notifications)
      .values({
        id: `notif_welcome_${userRow.id}`,
        userId: userRow.id,
        title: 'Welcome to ShopOn',
        body: 'Your account is ready with $250 starter wallet credit for live auctions and instant checkout.',
        kind: 'wallet',
        read: false,
        createdAtMs: now,
      })
      .onConflictDoNothing();

    return userRow;
  } catch (error) {
    wrapDbError('getOrCreateUser', error);
  }
}

export async function updateUserProfile(
  uid: string,
  input: {
    displayName: string;
    handle: string;
    shippingName: string;
    shippingAddress: string;
    shippingPhone: string;
  },
) {
  try {
    const updated = await db
      .update(users)
      .set({
        displayName: input.displayName.trim().slice(0, 80) || 'ShopOn Member',
        handle: sanitizeHandle(input.handle),
        shippingName: input.shippingName.trim().slice(0, 100),
        shippingAddress: input.shippingAddress.trim().slice(0, 240),
        shippingPhone: input.shippingPhone.trim().slice(0, 32),
        updatedAt: new Date(),
      })
      .where(eq(users.uid, uid))
      .returning();
    return updated[0] || null;
  } catch (error) {
    wrapDbError('updateUserProfile', error);
  }
}

export async function getUserBootstrapData(userId: number) {
  try {
    const [cartRows, orderRows, txRows, notifRows] = await Promise.all([
      db.select().from(cartItems).where(eq(cartItems.userId, userId)).orderBy(desc(cartItems.createdAt)),
      db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAtMs)).limit(50),
      db
        .select()
        .from(walletTransactions)
        .where(eq(walletTransactions.userId, userId))
        .orderBy(desc(walletTransactions.createdAtMs))
        .limit(50),
      db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAtMs))
        .limit(50),
    ]);
    return { cartRows, orderRows, txRows, notifRows };
  } catch (error) {
    wrapDbError('getUserBootstrapData', error);
  }
}

export async function depositWalletForUser(
  userId: number,
  amount: number,
  description?: string,
) {
  try {
    const cleanAmt = Math.min(Math.max(Math.round(amount * 100) / 100, 5), 5000);
    const descText = (description || `Added $${cleanAmt} to ShopOn Wallet`).trim().slice(0, 160);
    const now = Date.now();
    const txId = makeId('tx_dep');
    const notifId = makeId('notif');

    return await db.transaction(async (tx) => {
      const [current] = await tx.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!current) throw new Error('User not found');
      const nextBalance = Math.min(Math.round((current.walletBalance + cleanAmt) * 100) / 100, 1000000);

      const [updatedUser] = await tx
        .update(users)
        .set({ walletBalance: nextBalance, updatedAt: new Date() })
        .where(eq(users.id, userId))
        .returning();

      const [txRow] = await tx
        .insert(walletTransactions)
        .values({
          id: txId,
          userId,
          type: 'deposit',
          amount: cleanAmt,
          description: descText,
          referenceId: txId,
          createdAtMs: now,
        })
        .returning();

      const [notifRow] = await tx
        .insert(notifications)
        .values({
          id: notifId,
          userId,
          title: 'Wallet Credited',
          body: `${descText}. New balance: $${nextBalance.toFixed(2)}.`,
          kind: 'wallet',
          read: false,
          createdAtMs: now,
        })
        .returning();

      return { user: updatedUser, transaction: txRow, notification: notifRow };
    });
  } catch (error) {
    wrapDbError('depositWalletForUser', error);
  }
}

// --- Live Streams, Bids & Chat ---

export async function listLiveStreamsWithMessages() {
  await ensureCatalogSeeded();
  try {
    const streamRows = await db
      .select()
      .from(liveStreams)
      .where(eq(liveStreams.status, 'live'))
      .orderBy(desc(liveStreams.createdAtMs))
      .limit(40);

    if (streamRows.length === 0) return [];
    const ids = streamRows.map((s) => s.id);
    const msgRows = await db
      .select()
      .from(streamMessages)
      .where(inArray(streamMessages.streamId, ids))
      .orderBy(streamMessages.createdAtMs);

    const byStream = new Map<string, typeof msgRows>();
    for (const m of msgRows) {
      const list = byStream.get(m.streamId) || [];
      list.push(m);
      byStream.set(m.streamId, list);
    }

    return streamRows.map((row) => ({
      ...row,
      messages: (byStream.get(row.id) || []).slice(-50),
    }));
  } catch (error) {
    wrapDbError('listLiveStreamsWithMessages', error);
  }
}

export async function getLiveStreamWithMessages(streamId: string) {
  await ensureCatalogSeeded();
  try {
    const [row] = await db.select().from(liveStreams).where(eq(liveStreams.id, streamId)).limit(1);
    if (!row) return null;

    // Refresh expired curated demo timer on join so viewers can jump into live action
    let lotEndsAtMs = row.lotEndsAtMs;
    if (row.status === 'live' && row.isCurated && lotEndsAtMs < Date.now()) {
      lotEndsAtMs = Date.now() + 45_000;
      await db.update(liveStreams).set({ lotEndsAtMs }).where(eq(liveStreams.id, streamId));
    }

    const msgRows = await db
      .select()
      .from(streamMessages)
      .where(eq(streamMessages.streamId, streamId))
      .orderBy(streamMessages.createdAtMs);

    return {
      ...row,
      lotEndsAtMs,
      messages: msgRows.slice(-50),
    };
  } catch (error) {
    wrapDbError('getLiveStreamWithMessages', error);
  }
}

export async function createLiveStreamRow(input: {
  id: string;
  hostUid: string;
  hostHandle: string;
  title: string;
  category: string;
  lotTitle: string;
  coverImage: string;
  startingBid: number;
}) {
  try {
    const now = Date.now();
    const lotEndsAtMs = now + 60_000;
    return await db.transaction(async (tx) => {
      const [stream] = await tx
        .insert(liveStreams)
        .values({
          id: input.id,
          hostUid: input.hostUid,
          hostHandle: sanitizeHandle(input.hostHandle),
          title: input.title,
          category: input.category,
          lotTitle: input.lotTitle,
          coverImage: input.coverImage,
          startingBid: input.startingBid,
          currentBid: input.startingBid,
          bidCount: 0,
          baseViewerCount: 1,
          status: 'live',
          isCurated: false,
          lotEndsAtMs,
          createdAtMs: now,
        })
        .returning();

      const [welcomeMsg] = await tx
        .insert(streamMessages)
        .values({
          id: makeId('msg'),
          streamId: stream.id,
          senderUid: input.hostUid,
          senderHandle: stream.hostHandle,
          text: `Welcome to ${stream.title}! Opening bid starts at $${stream.startingBid}.`.slice(0, 280),
          kind: 'system',
          createdAtMs: now,
        })
        .returning();

      return { ...stream, messages: [welcomeMsg] };
    });
  } catch (error) {
    wrapDbError('createLiveStreamRow', error);
  }
}

export async function placeLiveBidInDb(input: {
  streamId: string;
  bidderUid: string;
  bidderHandle: string;
  amount: number;
}): Promise<
  | {
      ok: true;
      stream: Awaited<ReturnType<typeof getLiveStreamWithMessages>> & {};
      message: typeof streamMessages.$inferSelect;
    }
  | { ok: false; status: number; error: string }
> {
  await ensureCatalogSeeded();
  try {
    const cleanAmount = Math.round(input.amount * 100) / 100;
    const now = Date.now();

    const txResult = await db.transaction(async (tx) => {
      const [room] = await tx
        .select()
        .from(liveStreams)
        .where(eq(liveStreams.id, input.streamId))
        .limit(1);

      if (!room) {
        return { ok: false as const, status: 404, error: 'Live show not found.' };
      }
      if (room.status !== 'live') {
        return { ok: false as const, status: 400, error: 'This live show has already ended.' };
      }
      if (!Number.isFinite(cleanAmount) || cleanAmount <= room.currentBid || cleanAmount > 1000000) {
        return {
          ok: false as const,
          status: 400,
          error: `Bid must be higher than current bid ($${room.currentBid}).`,
        };
      }

      const minEnd = now + 15_000;
      const nextLotEndsAtMs = room.lotEndsAtMs < minEnd ? minEnd : room.lotEndsAtMs;
      const bidderHandle = sanitizeHandle(input.bidderHandle);

      const [updatedRoom] = await tx
        .update(liveStreams)
        .set({
          currentBid: cleanAmount,
          bidCount: room.bidCount + 1,
          highestBidderUid: input.bidderUid,
          highestBidderHandle: bidderHandle,
          lotEndsAtMs: nextLotEndsAtMs,
        })
        .where(eq(liveStreams.id, room.id))
        .returning();

      await tx.insert(streamBids).values({
        id: makeId('bid'),
        streamId: room.id,
        bidderUid: input.bidderUid,
        bidderHandle,
        amount: cleanAmount,
        createdAtMs: now,
      });

      const [chatMsg] = await tx
        .insert(streamMessages)
        .values({
          id: makeId('msg'),
          streamId: room.id,
          senderUid: input.bidderUid,
          senderHandle: bidderHandle,
          text: `Bid $${cleanAmount} on ${room.lotTitle}`.slice(0, 280),
          kind: 'bid',
          createdAtMs: now,
        })
        .returning();

      const recentMsgs = await tx
        .select()
        .from(streamMessages)
        .where(eq(streamMessages.streamId, room.id))
        .orderBy(streamMessages.createdAtMs);

      return {
        ok: true as const,
        stream: { ...updatedRoom, messages: recentMsgs.slice(-50) },
        message: chatMsg,
      };
    });

    return txResult;
  } catch (error) {
    wrapDbError('placeLiveBidInDb', error);
  }
}

export async function addLiveMessageInDb(input: {
  streamId: string;
  senderUid: string;
  senderHandle: string;
  text: string;
  kind: 'chat' | 'bid' | 'system';
}): Promise<
  | { ok: true; message: typeof streamMessages.$inferSelect }
  | { ok: false; status: number; error: string }
> {
  await ensureCatalogSeeded();
  try {
    const [room] = await db
      .select()
      .from(liveStreams)
      .where(eq(liveStreams.id, input.streamId))
      .limit(1);
    if (!room) {
      return { ok: false, status: 404, error: 'Live show not found.' };
    }
    if (room.status !== 'live') {
      return { ok: false, status: 400, error: 'Live chat is closed because this show ended.' };
    }
    const cleanText = input.text.trim().slice(0, 280);
    if (!cleanText) {
      return { ok: false, status: 400, error: 'Message cannot be empty.' };
    }
    const [message] = await db
      .insert(streamMessages)
      .values({
        id: makeId('msg'),
        streamId: room.id,
        senderUid: input.senderUid,
        senderHandle: sanitizeHandle(input.senderHandle),
        text: cleanText,
        kind: input.kind,
        createdAtMs: Date.now(),
      })
      .returning();
    return { ok: true, message };
  } catch (error) {
    wrapDbError('addLiveMessageInDb', error);
  }
}

export async function advanceLiveLotInDb(input: {
  streamId: string;
  hostUid: string;
  lotTitle: string;
  startingBid: number;
}): Promise<
  | {
      ok: true;
      stream: Awaited<ReturnType<typeof getLiveStreamWithMessages>> & {};
      message: typeof streamMessages.$inferSelect;
    }
  | { ok: false; status: number; error: string }
> {
  try {
    const cleanBid = Math.max(1, Math.min(100000, Math.round(input.startingBid * 100) / 100));
    const cleanLotTitle = input.lotTitle.trim().slice(0, 120);
    const now = Date.now();

    return await db.transaction(async (tx) => {
      const [room] = await tx
        .select()
        .from(liveStreams)
        .where(eq(liveStreams.id, input.streamId))
        .limit(1);
      if (!room) return { ok: false as const, status: 404, error: 'Live show not found.' };
      if (room.hostUid !== input.hostUid) {
        return { ok: false as const, status: 403, error: 'Only the host can advance lots.' };
      }
      if (room.status !== 'live') {
        return { ok: false as const, status: 400, error: 'Show has already ended.' };
      }

      const [updatedRoom] = await tx
        .update(liveStreams)
        .set({
          lotTitle: cleanLotTitle,
          startingBid: cleanBid,
          currentBid: cleanBid,
          bidCount: 0,
          highestBidderUid: null,
          highestBidderHandle: null,
          lotEndsAtMs: now + 45_000,
        })
        .where(eq(liveStreams.id, room.id))
        .returning();

      const [sysMsg] = await tx
        .insert(streamMessages)
        .values({
          id: makeId('msg'),
          streamId: room.id,
          senderUid: room.hostUid,
          senderHandle: room.hostHandle,
          text: `Next lot live now: ${cleanLotTitle} — starting at $${cleanBid}!`.slice(0, 280),
          kind: 'system',
          createdAtMs: now,
        })
        .returning();

      const recentMsgs = await tx
        .select()
        .from(streamMessages)
        .where(eq(streamMessages.streamId, room.id))
        .orderBy(streamMessages.createdAtMs);

      return {
        ok: true as const,
        stream: { ...updatedRoom, messages: recentMsgs.slice(-50) },
        message: sysMsg,
      };
    });
  } catch (error) {
    wrapDbError('advanceLiveLotInDb', error);
  }
}

export async function endLiveStreamInDb(
  streamId: string,
  hostUid: string,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  try {
    const [room] = await db.select().from(liveStreams).where(eq(liveStreams.id, streamId)).limit(1);
    if (!room) return { ok: false, status: 404, error: 'Live show not found.' };
    if (room.hostUid !== hostUid) {
      return { ok: false, status: 403, error: 'Only the host can end this live show.' };
    }
    await db.update(liveStreams).set({ status: 'ended' }).where(eq(liveStreams.id, streamId));
    return { ok: true };
  } catch (error) {
    wrapDbError('endLiveStreamInDb', error);
  }
}

// --- Listings (Pinned Drops) ---

export async function listActiveListings() {
  await ensureCatalogSeeded();
  try {
    const rows = await db
      .select()
      .from(listings)
      .orderBy(desc(listings.createdAtMs))
      .limit(80);
    return rows.filter((r) => r.status !== 'archived');
  } catch (error) {
    wrapDbError('listActiveListings', error);
  }
}

export async function createListingRow(input: {
  sellerUid: string;
  sellerHandle: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  price: number;
  stock: number;
  imageUrl: string;
}) {
  try {
    const [row] = await db
      .insert(listings)
      .values({
        id: makeId('item'),
        sellerUid: input.sellerUid,
        sellerHandle: sanitizeHandle(input.sellerHandle),
        title: input.title,
        description: input.description,
        category: input.category,
        condition: input.condition,
        price: input.price,
        stock: input.stock,
        imageUrl: input.imageUrl,
        status: 'active',
        isCurated: false,
        createdAtMs: Date.now(),
      })
      .returning();
    return row;
  } catch (error) {
    wrapDbError('createListingRow', error);
  }
}

export async function updateListingStatusForSeller(
  listingId: string,
  sellerUid: string,
  status: 'active' | 'sold' | 'archived',
) {
  try {
    const [updated] = await db
      .update(listings)
      .set({ status })
      .where(and(eq(listings.id, listingId), eq(listings.sellerUid, sellerUid)))
      .returning();
    return updated || null;
  } catch (error) {
    wrapDbError('updateListingStatusForSeller', error);
  }
}

export async function deleteListingForSeller(listingId: string, sellerUid: string) {
  try {
    const deleted = await db
      .delete(listings)
      .where(and(eq(listings.id, listingId), eq(listings.sellerUid, sellerUid)))
      .returning();
    return deleted.length > 0;
  } catch (error) {
    wrapDbError('deleteListingForSeller', error);
  }
}

// --- Cart ---

export async function upsertCartItemForUser(
  userId: number,
  input: {
    listingId: string;
    title: string;
    category: string;
    sellerHandle: string;
    imageUrl: string;
    price: number;
  },
) {
  try {
    const existing = await db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.userId, userId), eq(cartItems.listingId, input.listingId)))
      .limit(1);

    if (existing.length > 0) {
      const nextQty = Math.min(existing[0].quantity + 1, 99);
      const [updated] = await db
        .update(cartItems)
        .set({ quantity: nextQty })
        .where(eq(cartItems.id, existing[0].id))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(cartItems)
      .values({
        id: makeId('cart'),
        userId,
        listingId: input.listingId,
        title: input.title.trim().slice(0, 120),
        category: input.category,
        sellerHandle: sanitizeHandle(input.sellerHandle),
        imageUrl: input.imageUrl.trim().slice(0, 400),
        price: input.price,
        quantity: 1,
      })
      .returning();
    return created;
  } catch (error) {
    wrapDbError('upsertCartItemForUser', error);
  }
}

export async function updateCartItemQtyForUser(userId: number, itemId: string, delta: number) {
  try {
    const [existing] = await db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.id, itemId), eq(cartItems.userId, userId)))
      .limit(1);
    if (!existing) return null;

    const nextQty = existing.quantity + delta;
    if (nextQty <= 0) {
      await db.delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.userId, userId)));
      return { deleted: true as const };
    }
    const [updated] = await db
      .update(cartItems)
      .set({ quantity: Math.min(nextQty, 99) })
      .where(and(eq(cartItems.id, itemId), eq(cartItems.userId, userId)))
      .returning();
    return { deleted: false as const, item: updated };
  } catch (error) {
    wrapDbError('updateCartItemQtyForUser', error);
  }
}

export async function removeCartItemForUser(userId: number, itemId: string) {
  try {
    await db.delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.userId, userId)));
  } catch (error) {
    wrapDbError('removeCartItemForUser', error);
  }
}

// --- Orders (Atomic PostgreSQL Transaction) ---

export async function createOrderAtomic(
  userId: number,
  input: {
    buyerName: string;
    shippingAddress: string;
    shippingPhone: string;
    paymentMethod: 'wallet' | 'card' | 'cod';
    couponCode?: string;
  },
): Promise<
  | {
      ok: true;
      order: typeof orders.$inferSelect;
      walletBalance: number;
      transaction?: typeof walletTransactions.$inferSelect;
      notification: typeof notifications.$inferSelect;
    }
  | { ok: false; status: number; error: string }
> {
  try {
    return await db.transaction(async (tx) => {
      const [userRow] = await tx.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!userRow) return { ok: false as const, status: 404, error: 'Account not found.' };

      const items = await tx.select().from(cartItems).where(eq(cartItems.userId, userId));
      if (items.length === 0) {
        return { ok: false as const, status: 400, error: 'Your ShopOn cart is empty.' };
      }

      let subtotal = 0;
      let itemCount = 0;
      for (const item of items) {
        subtotal += item.price * item.quantity;
        itemCount += item.quantity;
      }
      subtotal = Math.round(subtotal * 100) / 100;

      let shippingAmount = subtotal >= 75 ? 0 : 7.5;
      let discountAmount = 0;
      let appliedCoupon: string | null = null;

      if (input.couponCode) {
        const coupon = lookupCoupon(input.couponCode);
        if (coupon && subtotal >= coupon.minSubtotal) {
          discountAmount = Math.min(coupon.discountAmount, subtotal);
          if (coupon.freeShipping) shippingAmount = 0;
          appliedCoupon = coupon.code;
        }
      }

      const totalAmount = Math.max(
        0.5,
        Math.round((subtotal - discountAmount + shippingAmount) * 100) / 100,
      );

      if (input.paymentMethod === 'wallet' && userRow.walletBalance < totalAmount) {
        return {
          ok: false as const,
          status: 400,
          error: 'Insufficient ShopOn Wallet balance. Top up your wallet or pick Card/COD.',
        };
      }

      const orderId = makeId('ord');
      const summaryTitle = (
        items.length === 1 ? items[0].title : `${items[0].title} + ${items.length - 1} more`
      ).slice(0, 140);
      const primaryImageUrl = items[0].imageUrl.slice(0, 400);
      const now = Date.now();

      const [createdOrder] = await tx
        .insert(orders)
        .values({
          id: orderId,
          userId,
          buyerName: input.buyerName.trim().slice(0, 100),
          shippingAddress: input.shippingAddress.trim().slice(0, 240),
          shippingPhone: input.shippingPhone.trim().slice(0, 32),
          paymentMethod: input.paymentMethod,
          couponCode: appliedCoupon,
          discountAmount,
          shippingAmount,
          totalAmount,
          itemCount,
          summaryTitle,
          primaryImageUrl,
          status: 'confirmed',
          createdAtMs: now,
        })
        .returning();

      let nextBalance = userRow.walletBalance;
      let txRow: typeof walletTransactions.$inferSelect | undefined;

      if (input.paymentMethod === 'wallet') {
        nextBalance = Math.max(0, Math.round((userRow.walletBalance - totalAmount) * 100) / 100);
        await tx
          .update(users)
          .set({ walletBalance: nextBalance, updatedAt: new Date() })
          .where(eq(users.id, userId));

        const [insertedTx] = await tx
          .insert(walletTransactions)
          .values({
            id: makeId('tx_buy'),
            userId,
            type: 'purchase',
            amount: -totalAmount,
            description: `Order #${orderId.slice(-6).toUpperCase()}: ${summaryTitle}`.slice(0, 160),
            referenceId: orderId,
            createdAtMs: now,
          })
          .returning();
        txRow = insertedTx;
      }

      await tx.delete(cartItems).where(eq(cartItems.userId, userId));

      const [notifRow] = await tx
        .insert(notifications)
        .values({
          id: makeId('notif'),
          userId,
          title: `Order #${orderId.slice(-6).toUpperCase()} Confirmed`,
          body: `Your order for ${summaryTitle} ($${totalAmount.toFixed(2)}) is confirmed and preparing for shipment.`.slice(
            0,
            280,
          ),
          kind: 'order',
          read: false,
          createdAtMs: now,
        })
        .returning();

      return {
        ok: true as const,
        order: createdOrder,
        walletBalance: nextBalance,
        transaction: txRow,
        notification: notifRow,
      };
    });
  } catch (error) {
    wrapDbError('createOrderAtomic', error);
  }
}

export async function cancelOrderForUser(userId: number, orderId: string) {
  try {
    const [updated] = await db
      .update(orders)
      .set({ status: 'cancelled' })
      .where(and(eq(orders.id, orderId), eq(orders.userId, userId)))
      .returning();
    return updated || null;
  } catch (error) {
    wrapDbError('cancelOrderForUser', error);
  }
}

// --- Notifications ---

export async function createNotificationForUser(
  userId: number,
  input: { title: string; body: string; kind: 'order' | 'bid' | 'live' | 'wallet' },
) {
  try {
    const [row] = await db
      .insert(notifications)
      .values({
        id: makeId('notif'),
        userId,
        title: input.title.trim().slice(0, 100),
        body: input.body.trim().slice(0, 280),
        kind: input.kind,
        read: false,
        createdAtMs: Date.now(),
      })
      .returning();
    return row;
  } catch (error) {
    wrapDbError('createNotificationForUser', error);
  }
}

export async function markAllNotificationsReadForUser(userId: number) {
  try {
    await db.update(notifications).set({ read: true }).where(eq(notifications.userId, userId));
  } catch (error) {
    wrapDbError('markAllNotificationsReadForUser', error);
  }
}

// --- Gift Cards (PostgreSQL Unique Single-Use Enforcement + Atomic Wallet Credit) ---

export async function listRedeemedGiftCardsForUser(userId: number): Promise<string[]> {
  try {
    const rows = await db
      .select({ code: giftCardRedemptions.code })
      .from(giftCardRedemptions)
      .where(eq(giftCardRedemptions.userId, userId));
    return rows.map((r) => r.code);
  } catch (error) {
    wrapDbError('listRedeemedGiftCardsForUser', error);
  }
}

export async function redeemGiftCardAtomic(
  userId: number,
  rawCode: string,
): Promise<
  | {
      ok: true;
      code: string;
      value: number;
      walletBalance: number;
      transaction: typeof walletTransactions.$inferSelect;
      notification: typeof notifications.$inferSelect;
    }
  | { ok: false; status: number; error: string }
> {
  const code = rawCode.trim().toUpperCase();
  const value = lookupGiftCard(code);
  if (!value) {
    return {
      ok: false,
      status: 400,
      error: 'Invalid gift card code. Try SHOPON25, WIN50, or GRAIL100.',
    };
  }

  try {
    return await db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(giftCardRedemptions)
        .where(and(eq(giftCardRedemptions.userId, userId), eq(giftCardRedemptions.code, code)))
        .limit(1);

      if (existing.length > 0) {
        return {
          ok: false as const,
          status: 400,
          error: `Gift card ${code} has already been redeemed on this account.`,
        };
      }

      await tx.insert(giftCardRedemptions).values({
        userId,
        code,
        amount: value,
      });

      const [userRow] = await tx.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!userRow) {
        return { ok: false as const, status: 404, error: 'Account not found.' };
      }

      const nextBalance = Math.min(Math.round((userRow.walletBalance + value) * 100) / 100, 1000000);
      await tx
        .update(users)
        .set({ walletBalance: nextBalance, updatedAt: new Date() })
        .where(eq(users.id, userId));

      const now = Date.now();
      const txId = makeId('tx_gc');
      const [txRow] = await tx
        .insert(walletTransactions)
        .values({
          id: txId,
          userId,
          type: 'deposit',
          amount: value,
          description: `Gift Card ${code} redeemed`,
          referenceId: code,
          createdAtMs: now,
        })
        .returning();

      const [notifRow] = await tx
        .insert(notifications)
        .values({
          id: makeId('notif'),
          userId,
          title: 'Gift Card Redeemed',
          body: `Gift card ${code} (+$${value}) credited to your ShopOn Wallet. New balance: $${nextBalance.toFixed(2)}.`,
          kind: 'wallet',
          read: false,
          createdAtMs: now,
        })
        .returning();

      return {
        ok: true as const,
        code,
        value,
        walletBalance: nextBalance,
        transaction: txRow,
        notification: notifRow,
      };
    });
  } catch (error) {
    wrapDbError('redeemGiftCardAtomic', error);
  }
}

// --- Support, User Reports & Tax Exemption Tickets ---

export async function listSupportTicketsForUser(userId: number) {
  try {
    return await db
      .select()
      .from(supportTickets)
      .where(eq(supportTickets.userId, userId))
      .orderBy(desc(supportTickets.createdAtMs))
      .limit(25);
  } catch (error) {
    wrapDbError('listSupportTicketsForUser', error);
  }
}

export async function createSupportTicketRow(
  userId: number,
  input: { kind: 'support' | 'report' | 'tax_exemption'; subject: string; details: string },
) {
  try {
    const prefix = input.kind === 'report' ? 'RPT' : input.kind === 'tax_exemption' ? 'TAX' : 'SHP';
    const [row] = await db
      .insert(supportTickets)
      .values({
        id: `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`,
        userId,
        kind: input.kind,
        subject: input.subject.trim().slice(0, 140),
        details: input.details.trim().slice(0, 800),
        status: input.kind === 'tax_exemption' ? 'under_review' : 'open',
        createdAtMs: Date.now(),
      })
      .returning();
    return row;
  } catch (error) {
    wrapDbError('createSupportTicketRow', error);
  }
}
