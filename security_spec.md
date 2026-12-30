# CareerBridge Security Specification (Payload-First TDD)

## 1. Data Invariants
1. A `/users/{userId}` document may only be read, created, updated, or deleted when `request.auth != null && request.auth.uid == userId` and `isValidId(userId)`.
2. No user can list `/users` — preventing email or profile enumeration across accounts.
3. A `/users/{userId}` document's `uid` must equal `userId` and `request.auth.uid`, and `uid` and `createdAt` are immutable after creation.
4. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. No arbitrary or shadow fields (e.g., `role`, `isAdmin`, `subscriptionTier`) are permitted on `/users/{userId}` or `/users/{userId}/workspaceData/{docId}`.
6. A `/users/{userId}/workspaceData/{docId}` document requires `ownerId == request.auth.uid == userId`, `docId` in the explicit slice allowlist, and `docId == sliceKey`.
7. All strings enforce explicit `.size()` bounds and arrays enforce bounded `.size()` limits to prevent storage exhaustion.
8. Backend `/api/ai/*` endpoints verify the Firebase ID token (`Authorization: Bearer <token>`) via `firebase-admin` `verifyIdToken()` before invoking Gemini.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with `PERMISSION_DENIED`)
1. **Cross-user profile read**: User B (`uid_b`) attempts `get /users/uid_a`.
2. **User directory scraping**: Any authenticated user attempts `list /users`.
3. **Identity spoofing on create**: User A (`uid_a`) creates `/users/uid_a` with `{ "uid": "uid_b" }`.
4. **Shadow privilege field on create**: User A creates `/users/uid_a` with `{ "isAdmin": true }`.
5. **Shadow privilege field on update**: User A updates `/users/uid_a` adding `{ "role": "admin" }`.
6. **Immutable field tampering**: User A updates `/users/uid_a` changing `uid` or `createdAt`.
7. **Forged client timestamp**: User A creates `/users/uid_a` with `createdAt: "2020-01-01T00:00:00Z"`.
8. **ID poisoning**: User A writes to `/users/uid_a/workspaceData/` with a 200-char or invalid-character `docId`.
9. **Unauthorized slice key**: User A writes to `/users/uid_a/workspaceData/admin_overrides`.
10. **Cross-user workspace write**: User B attempts `set /users/uid_a/workspaceData/skills`.
11. **Value poisoning**: User A updates `/users/uid_a` with `fullName` > 120 chars or `weeklyHours: 999`.
12. **Unauthenticated read/write**: Unauthenticated client accesses `/users/uid_a` or `/users/uid_a/workspaceData/skills`.
