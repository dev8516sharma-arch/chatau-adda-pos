# CHATAU ADDA POS — Security Specification

## 1. Data Invariants
1. **Admin-Only Zero-Trust Access**: Every collection (`sales`, `menu`, `settings`, `expenses`, `payments`, `bill_counters`, `daily_closings`) is strictly inaccessible publicly or to non-admin users. Only a verified admin (`dev8516sharma@gmail.com` with `email_verified == true` or an entry in `/admins/{uid}`) may read, list, create, update, or delete records.
2. **PII Protection**: Customer names and mobile numbers in `sales` and `payments` are never publicly readable or listable.
3. **Immutable Creation Audit**: `createdAt` and `createdBy` must equal `request.time` and `request.auth.uid` on creation, and cannot be mutated on update.
4. **No Orphaned Payments**: Every payment created in `payments` must link to an existing `saleId` (or a sale created atomically in the same transaction via `existsAfter`).
5. **Financial Integrity**: `grandTotal >= 0`, `amountPaid >= 0`, `balanceDue >= 0`, `payment.amount > 0`, `expense.amount > 0`, and `menu.price >= 0`.
6. **Strict Schema Enforcement**: Every write checks `hasAll` and `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, and enforces `.size()` bounds on every string and array.
7. **Console-Only Admin Registry**: `/admins/{uid}` is strictly deny-write from all client SDKs.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read of `/sales`**: `auth: null`, `GET /sales/s1`
2. **Unverified admin email spoof**: `auth: { uid: 'x', token: { email: 'dev8516sharma@gmail.com', email_verified: false } }`, `LIST /sales`
3. **Non-admin authenticated user reading `/payments`**: `auth: { uid: 'u2', token: { email: 'other@gmail.com', email_verified: true } }`, `LIST /payments`
4. **Self-promotion in `/admins`**: `auth: verifiedAdmin`, `SET /admins/u2 { active: true }`
5. **Shadow ghost field on `/menu` create**: `{ name: 'Tea', price: 20, category: 'Tea', available: true, isAdmin: true, createdAt: serverTimestamp, updatedAt: serverTimestamp, createdBy: uid }`
6. **Negative price on `/menu` create**: `{ name: 'Tea', price: -10, category: 'Tea', available: true, ... }`
7. **Client-forged `createdAt` on `/sales` create**: `{ ..., createdAt: Timestamp('2020-01-01'), ... }`
8. **Spoofed `createdBy` on `/expenses` create**: `{ ..., createdBy: 'another-uid', ... }`
9. **Zero or negative payment amount**: `{ saleId: 's1', amount: 0, method: 'Cash', ... }`
10. **Orphaned payment pointing to non-existent sale**: `{ saleId: 'does_not_exist_999', amount: 100, ... }`
11. **Oversized ID poisoning**: `SET /menu/${'a'.repeat(200)} { ... }`
12. **Immutable field mutation on `/sales` update**: `UPDATE /sales/s1 { billNumber: 'FAKE-999' }`

## 3. Red Team Audit Matrix
- **Shadow Update Test**: Blocked by `keys().hasOnly(...)` on create and `diff(existing()).affectedKeys().hasOnly(...)` on update.
- **Email Spoofing Test**: Blocked by `request.auth.token.email_verified == true`.
- **PII Blanket Test**: Blocked — all reads require `isAdmin()`.
- **Query Trust Test**: Blocked — `allow list` explicitly evaluates `isAdmin()`.
- **Value Poisoning Test**: Blocked — `isValid[Entity](incoming())` runs on both create and update with type and `.size()` checks.
