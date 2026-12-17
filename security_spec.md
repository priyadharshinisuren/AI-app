# ShopOn Security Specification

## 1. Data Invariants
- **PII Isolation**: User emails, shipping addresses, phone numbers, and wallet balances live exclusively in `/users/{userId}` and can never be read or listed by another user. Public handles live separately in `/publicProfiles/{userId}`.
- **Parent Master Gate**: Every subcollection write (`/users/{userId}/cart`, `/users/{userId}/transactions`, `/users/{userId}/notifications`, `/streams/{streamId}/bids`, `/streams/{streamId}/messages`) verifies parent existence and parent state (`exists(...)` / `get(...)`).
- **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`.
- **Immutable Ledger & Terminal States**: Bids, wallet transactions, and chat messages are append-only; ended streams (`status == 'ended'`) and delivered/cancelled orders cannot be mutated.
- **Bid Monotonicity**: Placing a bid on `/streams/{streamId}` requires `incoming().currentBid > existing().currentBid`, `incoming().bidCount == existing().bidCount + 1`, and `incoming().highestBidderId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **PII Cross-User Read**: User B attempts `get('/users/userA')`.
2. **Shadow Field Injection**: User A creates `/listings/item1` with an extra `isAdmin: true` ghost field.
3. **Identity Spoofing on Listing**: User A creates `/listings/item2` setting `sellerId: 'userB'`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` creates `/streams/show1`.
5. **Client Timestamp Forgery**: User A creates `/orders/ord1` with a backdated client timestamp instead of `request.time`.
6. **ID Poisoning**: User A writes to `/listings/$$$invalid..id` or a 200-char ID.
7. **Bid Lowering Attack**: User B updates `/streams/show1` setting `currentBid` lower than `existing().currentBid`.
8. **Host Hijack During Bid**: User B updates `/streams/show1` attempting to modify `hostId` alongside `currentBid`.
9. **Terminal State Resurrection**: Host updates an already `ended` stream back to `live`.
10. **Order Tampering After Cancellation**: Buyer updates an order with `status: 'cancelled'` back to `confirmed`.
11. **Wallet Transaction Deletion**: User A attempts to delete or edit `/users/userA/transactions/tx1`.
12. **Orphaned Bid on Ended/Missing Stream**: User B writes `/streams/nonexistent/bids/b1`.
