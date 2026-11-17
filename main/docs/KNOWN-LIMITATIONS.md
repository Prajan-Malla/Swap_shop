# Known Limitations (v1)

## Out of scope by design
These were excluded in the project plan and may be future improvements:
- Online payments, shipping/delivery, delivery tracking
- Direct messaging (buyers use the **Email seller** link instead)
- University email verification (any email can register)
- Recommendations and advertising

## Security trade-offs
- **CSRF protection is disabled.** The API relies on a `SameSite=Lax`
  HttpOnly session cookie and a strict CORS allow-list, which blocks the common
  cross-site attacks in modern browsers. A production deployment should enable
  Spring Security's CSRF tokens (cookie-to-header) or move to token auth.
- **No rate limiting** on login or registration (no brute-force protection).
- **No password reset** flow.
- **Database password history:** an earlier commit (`b27f371`) included the
  PostgreSQL password in `application.properties`. It is now in a git-ignored
  file, but it is still in Git history. **Change that PostgreSQL password.**
- Seller email is visible to any logged-in student on the details page.

## Functional limits
- One image per listing.
- Images are stored on the backend's local disk (`backend/uploads/`), not in
  cloud storage, so they do not survive moving to a new server unless copied.
- Search is a simple case-insensitive "contains" match on title and
  description (no typo tolerance or ranking).
- Sold listings are hidden from Browse but can still be opened by direct link.
- Deleting a listing is permanent (no undo / trash).
- The schema is managed by Hibernate `ddl-auto=update`, not by migrations
  (Flyway/Liquibase). Fine for a class project; risky for production data.
- No admin role or moderation tools.
- The frontend has no automated UI tests; it was tested manually (see TESTING.md).
- Mobile layout has responsive CSS but has not been formally tested on devices.
