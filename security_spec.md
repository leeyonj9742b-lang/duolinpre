# VerbaPrep Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections (`vocabProgress`, `practiceSessions`) is strictly owned by `userId` and may only be read, written, or listed by an authenticated, email-verified user whose `request.auth.uid == userId`.
2. **Master Gate Relational Integrity**: Subcollection writes (`vocabProgress`, `practiceSessions`) verify the parent `/users/{userId}` document exists (`exists()`).
3. **Zero PII Storage**: Email addresses, phone numbers, and street addresses are never stored inside Firestore documents; authentication identity stays inside Firebase Auth.
4. **Strict Schemas & No Shadow Fields**: Every create and update passes an `isValid*` helper checking exact types, numeric ranges, regex ID patterns, and strict `keys().hasAll(...)` / `keys().hasOnly(...)` allowlists.
5. **Immutable Identity & Timestamps**: `userId`, `wordId`, `sessionId`, and `createdAt` cannot change after creation. Server time (`request.time`) is strictly enforced on `createdAt` and `updatedAt`.
6. **Terminal Practice Sessions**: Completed `practiceSessions` cannot be modified (`allow update: if false;`) to prevent retroactive score tampering; owners may only create or delete their own sessions.

## 2. The Dirty Dozen Adversarial Payloads
1. **Identity Spoofing on Profile Create**: Creating `/users/alice` while authenticated as `bob` -> `PERMISSION_DENIED`.
2. **UID Field Mismatch**: Creating `/users/alice` with `data.userId = "bob"` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Writing with `request.auth.token.email_verified = false` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection (Profile)**: Adding `isAdmin: true` to `/users/alice` -> `PERMISSION_DENIED`.
5. **Out-of-Range DET Score**: Setting `estimatedOverall: 999` or `targetScore: 10` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Sending a backdated `createdAt` or `updatedAt` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating `/users/alice/vocabProgress/` with a 200-char or special-char document ID -> `PERMISSION_DENIED`.
8. **Invalid Enum Injection**: Setting `moduleType: "admin_hack"` or `status: "godmode"` -> `PERMISSION_DENIED`.
9. **Oversized Response Payload**: Sending a 5,000-character `responseText` or 1,000-character `personalNote` -> `PERMISSION_DENIED`.
10. **Retroactive Session Tampering**: Calling `update` on an existing `practiceSessions/{sessionId}` -> `PERMISSION_DENIED`.
11. **Orphaned Subcollection Write**: Creating `vocabProgress/word_1` when parent `/users/{userId}` does not exist -> `PERMISSION_DENIED`.
12. **Cross-Tenant List Scraping**: Querying `/users/{alice}/practiceSessions` while authenticated as `bob` -> `PERMISSION_DENIED`.
