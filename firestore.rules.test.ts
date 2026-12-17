/**
 * ShopOn Firestore Security Rules Verification Spec
 * Maps each of the Dirty Dozen adversarial payloads from security_spec.md
 * to expected PERMISSION_DENIED assertions when executed against the Firebase Emulator.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  actor: { uid: string; emailVerified: boolean } | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenSecurityCases: SecurityTestCase[] = [
  {
    id: 1,
    name: 'PII Cross-User Read',
    actor: { uid: 'userB', emailVerified: true },
    operation: 'get',
    path: 'users/userA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Listing',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: 'listings/item_shadow',
    payload: { sellerId: 'userA', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity Spoofing on Listing',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: 'listings/item_spoof',
    payload: { sellerId: 'userB', sellerHandle: 'userB', title: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    actor: { uid: 'userUnverified', emailVerified: false },
    operation: 'create',
    path: 'streams/show_unverified',
    payload: { hostId: 'userUnverified', status: 'live' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Client Timestamp Forgery',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: 'orders/ord_forged_time',
    payload: { buyerId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Document ID Poisoning',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: 'listings/bad$id..injection',
    payload: { sellerId: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Bid Lowering Attack',
    actor: { uid: 'userB', emailVerified: true },
    operation: 'update',
    path: 'streams/show1',
    payload: { currentBid: 1, bidCount: 2, highestBidderId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Host Hijack During Bid',
    actor: { uid: 'userB', emailVerified: true },
    operation: 'update',
    path: 'streams/show1',
    payload: { hostId: 'userB', currentBid: 999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Terminal State Resurrection on Ended Stream',
    actor: { uid: 'hostA', emailVerified: true },
    operation: 'update',
    path: 'streams/ended_show',
    payload: { status: 'live' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Order Tampering After Cancellation',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'update',
    path: 'orders/cancelled_ord',
    payload: { status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Wallet Transaction Deletion',
    actor: { uid: 'userA', emailVerified: true },
    operation: 'delete',
    path: 'users/userA/transactions/tx1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned Bid on Missing Stream',
    actor: { uid: 'userB', emailVerified: true },
    operation: 'create',
    path: 'streams/missing_stream/bids/bid1',
    payload: { streamId: 'missing_stream', bidderId: 'userB', amount: 50 },
    expected: 'PERMISSION_DENIED',
  },
];
