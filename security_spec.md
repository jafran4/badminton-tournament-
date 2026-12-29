# Security Specification — Friends Badminton Championship 2026

## 1. Data Invariants

1. **Public Read / Admin-Only Write**: Public visitors may read `/tournament/fbc-2026`, `/teams/{teamId}`, and `/matches/{matchId}` so live scores and brackets are publicly viewable. No PII (emails, phone numbers, addresses) is stored in any public collection.
2. **Verified Admin Gate**: Every write (`create`, `update`, `delete`) requires `request.auth != null`, `request.auth.token.email_verified == true`, and either the bootstrapped verified admin email (`likhonfarazi401@gmail.com`) or an existing record in `/admins/$(request.auth.uid)`.
3. **Closed Admin Allowlist**: `/admins/{adminUid}` is strictly read-only for the owning admin and write-denied from all client SDKs (`allow write: if false`). No user can self-assign admin privileges.
4. **Strict Match Integrity**: A match cannot be marked `completed` without both `teamAId` and `teamBId` assigned, a non-empty `winnerTeamId` matching either `teamAId` or `teamBId`, and a decisive score (`scoreA != scoreB` or `pointsA != pointsB`).
5. **Bounded Arrays & Strings**: `sets` array has `size() <= 3`, every string field enforces `size()` limits, every ID path variable enforces `isValidId()` and collection-specific regex patterns (`^team-[1-7]$`, `^match-[1-6]$`).
6. **Temporal Integrity**: All writes require `updatedAt == request.time`.
7. **Default Deny**: Catch-all rule denies all unmatched paths.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Anonymous Score Tampering**: Unauthenticated `update` on `/matches/match-1` setting `winnerTeamId: "team-2"` -> DENIED.
2. **Non-Admin Authenticated Write**: Signed-in non-admin user (`other@gmail.com`, `email_verified: true`) writes `/matches/match-1` -> DENIED.
3. **Unverified Admin Email Spoof**: Signed-in user with `email: "likhonfarazi401@gmail.com"` and `email_verified: false` writes `/matches/match-1` -> DENIED.
4. **Self-Assigned Admin Escalation**: Authenticated user creates `/admins/{ownUid}` with `{ uid: ownUid, role: "admin" }` -> DENIED.
5. **Shadow Ghost Field Injection**: Admin creates `/teams/team-1` with extra field `isChampionForever: true` -> DENIED (`hasOnly`).
6. **Oversized ID Poisoning**: Admin creates `/matches/match-1_<1500 chars>` -> DENIED (`isValidId` + regex).
7. **Unbounded Sets Array Attack**: Admin updates `/matches/match-1` with `sets` array containing 25 elements -> DENIED (`sets.size() <= 3`).
8. **Type-Poisoned Winner Field**: Admin updates `/matches/match-1` setting `winnerTeamId: true` (boolean) -> DENIED (`isValidMatch`).
9. **Completed Match Missing Winner**: Admin updates `/matches/match-1` setting `status: "completed", winnerTeamId: ""` -> DENIED.
10. **Forged Winner Team**: Admin updates `/matches/match-1` (`team-2` vs `team-7`) with `winnerTeamId: "team-1"` -> DENIED.
11. **Client-Spoofed Timestamp**: Admin writes `/tournament/fbc-2026` with client Date instead of `request.time` -> DENIED.
12. **Team Count / Pattern Poisoning**: Admin creates `/teams/team-99` with `number: 99` -> DENIED.
