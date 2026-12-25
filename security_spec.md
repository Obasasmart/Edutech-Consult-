# Edutech Consult Security Specification

## Data Invariants
1. Only authenticated, email-verified administrators (matching the bootstrapped owner email or present in `/admins/{uid}`) may create, update, or delete articles, announcements, advertisements, or site settings.
2. Public visitors may read `/articles/{articleId}` only when `status == 'Published'`; drafts and scheduled posts are strictly admin-only.
3. Public visitors may create `/enquiries/{enquiryId}` only with `status == 'New'`, empty `adminNotes`, strict key allowlists, server timestamps, and bounded string lengths. Only administrators may read, list, update, or delete enquiries.
4. No user can self-assign admin privileges by writing to `/admins/{uid}`.
5. Immutable fields (`createdAt`, `authorUid` on articles, `source` on enquiries) cannot be changed after creation.
6. All document IDs match `^[a-zA-Z0-9_\-]+$` with maximum length 128 characters.

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Escalation**: Non-admin authenticated user creates `/admins/{theirUid}` with `{ "role": "super_admin" }`.
2. **Email Spoofing**: User with matching admin email string but `email_verified: false` attempts to write `/articles/a1`.
3. **Draft Article Exfiltration**: Unauthenticated visitor sends `get` on `/articles/draft-1` where `status == "Draft"`.
4. **Enquiry PII Scrape**: Non-admin authenticated user calls `list` on `/enquiries`.
5. **Shadow Field Injection on Article**: Admin sends `create` on `/articles/a1` containing unexpected key `"isSystemVerified": true`.
6. **Enquiry Status Forgery**: Visitor submits `/enquiries/e1` with `"status": "Resolved"` instead of `"New"`.
7. **Author UID Spoofing**: Admin creates `/articles/a1` with `"authorUid": "someone-else"`.
8. **ID Poisoning**: Attacker targets `/articles/` + `"a".repeat(200)` or `"../../escape"`.
9. **Client Timestamp Forgery**: Visitor submits `/enquiries/e1` with client-chosen `createdAt` not equal to `request.time`.
10. **Oversized Message Flood**: Visitor submits `/enquiries/e1` with a 50KB `message` string (> 4000 chars).
11. **Unbounded Tags Array**: Admin updates `/articles/a1` with 25 tags (> 10 max) or non-string first element `[123]`.
12. **Immutable Field Mutation**: Admin updates `/articles/a1` attempting to alter `createdAt` or `authorUid`.
