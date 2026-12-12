# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every unmatched Firestore path denies all `read` and `write` operations.
2. **Singleton Public Profile**: `/portfolio_public/{docId}` only permits `docId == 'profile'`. Public visitors may `get` this document for live portfolio viewing, while `list`, `create`, `update`, and `delete` are strictly blocked for non-admins.
3. **Verified Admin-Only Writes**: Only an authenticated user with `request.auth.token.email_verified == true` who is either the bootstrapped owner (`chandrumohan550@gmail.com`) or listed in `/admins/{uid}` may create or update `/portfolio_public/profile`.
4. **No PII Leakage**: Private credentials (`password`, `passwordHash`, `backupEmail`, `recoveryPhoneNumber`) are never stored in `/portfolio_public/profile`. Admin directory documents under `/admins/{adminUid}` are strictly isolated to verified admins (`get` own record or bootstrapped admin).
5. **Strict Schema & No Shadow Fields**: Every write to `/portfolio_public/profile` and `/admins/{adminUid}` validates exact allowed keys (`hasAll` + `hasOnly`), strict types, string/map/array size ceilings, `ownerUid == request.auth.uid`, and server-enforced timestamps (`request.time`).
6. **Immutability**: `/admins/{adminUid}` enforces immutable `uid` and `createdAt` on update.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Profile Overwrite**: Unauthenticated `setDoc` on `/portfolio_public/profile`.
2. **Non-Admin Authenticated Profile Overwrite**: Signed-in non-admin user (`attacker@example.com`, `email_verified: true`) attempts `setDoc` on `/portfolio_public/profile`.
3. **Unverified Admin Email Spoof**: User claiming `chandrumohan550@gmail.com` with `email_verified: false` attempts `updateDoc` on `/portfolio_public/profile`.
4. **Shadow / Ghost Field Injection**: Admin writes `/portfolio_public/profile` with an undeclared extra field `isSuperAdmin: true`.
5. **Owner UID Spoofing**: Admin writes `/portfolio_public/profile` with `ownerUid: "some-other-uid"` != `request.auth.uid`.
6. **Client Timestamp Forgery**: Admin writes `/portfolio_public/profile` with a forged past/future `updatedAt` timestamp instead of `request.time`.
7. **Invalid Document ID Poisoning**: Admin attempts to write `/portfolio_public/not-profile` or a 200-char junk ID.
8. **Resource Exhaustion (Oversized String)**: Admin writes `/portfolio_public/profile` with `about.biography` exceeding 50,000 characters or `updatedAtIso` exceeding 64 characters.
9. **Value Type Poisoning**: Admin writes `/portfolio_public/profile` with `version: "one"` (string instead of integer) or `about: "invalid"` (string instead of map).
10. **Self-Assigned Admin Escalation**: Non-admin authenticated user attempts to create `/admins/{theirUid}` with `role: "admin"`.
11. **PII / Admin Directory Scraping**: Non-admin user attempts `get` or `list` on `/admins/{adminUid}` or `list` on `/portfolio_public`.
12. **Immutable Field Tampering**: Bootstrapped admin attempts to update `/admins/{adminUid}` changing `createdAt` or `uid`.
