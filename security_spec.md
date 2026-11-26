# Security Specification — IronPulse Firestore Rules

## 1. Data Invariants
1. **Strict Ownership**: Every `/userWorkouts/{userId}` document is strictly owned by `request.auth.uid == userId` and `data.ownerId == request.auth.uid`.
2. **Verified Identity**: Only authenticated users with `request.auth.token.email_verified == true` may read or write their document.
3. **Strict Schema & Key Whitelisting**: Documents in `/userWorkouts/{userId}` must contain all 10 required keys (`ownerId`, `activeProgramId`, `selectedDayIdByProgram`, `selectedVariantBySlot`, `loggedSetsByDayAndSlot`, `completedSessions`, `weeklyHistoryByBenchmark`, `lastSavedAt`, `createdAt`, `updatedAt`) and no shadow fields (`hasOnly`).
4. **Immutability & Temporal Integrity**: `ownerId` and `createdAt` are immutable on update; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.

## 2. The "Dirty Dozen" Payloads
1. Unauthenticated read or write attempt (`request.auth == null`).
2. Unverified email write attempt (`request.auth.token.email_verified == false`).
3. Cross-user read attempt (`userId != request.auth.uid`).
4. Owner spoofing on create (`incoming().ownerId != request.auth.uid`).
5. Shadow field injection (`incoming().isAdmin = true`).
6. Invalid program enum (`activeProgramId = "invalid_program"`).
7. Oversized `lastSavedAt` string (`lastSavedAt.size() > 32`).
8. Mutating `ownerId` on update (`incoming().ownerId != existing().ownerId`).
9. Mutating `createdAt` on update (`incoming().createdAt != existing().createdAt`).
10. Client-forged `updatedAt` timestamp (`incoming().updatedAt != request.time`).
11. Poisoned path ID (`userId` exceeding 128 chars or invalid regex).
12. Oversized map payload (`selectedVariantBySlot.size() > 100`).
