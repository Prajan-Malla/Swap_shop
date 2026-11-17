# Test Results

Last run: 2026-11-17.

## Automated backend tests

`cd backend && ./mvnw test`: **14 tests, 0 failures.**
They run the full Spring Boot app against an in-memory H2 database using MockMvc
(`src/test/java/.../ApiIntegrationTests.java`).

| Area                  | Test                                         | Checks |
|-----------------------|----------------------------------------------|--------|
| Accounts              | `registerStoresHashedPasswordAndRejectsDuplicates` | Password stored as BCrypt hash, not plain text; duplicate email (any case) → 409 |
|                       | `registerValidatesInput`                      | Bad email, short password → 400 with message |
|                       | `loginWithWrongPasswordFails`                 | → 401 "Invalid email or password" |
|                       | `meReturnsUserAndLogoutEndsSession`           | `/me` works, never returns password; after logout `/me` → 401 |
| Unauthenticated       | `protectedRoutesRequireLogin`                 | Browse, categories, mine, create, delete → 401 JSON |
| Invalid input         | `createListingValidatesFields`                | Negative / zero / non-numeric price, unknown category, blank title, missing description, missing image → 400; nothing saved |
| Image limits          | `imageTypeIsCheckedByContentNotName`          | HTML file named `.png` rejected; real JPEG named `.html` stored as `.jpg` |
|                       | `imageOver5MbIsRejected`                      | → 400 |
| Browse/search         | `browseSearchAndFilter`                       | Newest first; keyword matches title or description; category filter; keyword **AND** category |
|                       | `paginationReturns20PerPage`                  | 20 per page, `hasMore`, `totalCount`, negative page → 400 |
| Details / missing IDs | `detailsAndMissingIds`                        | Details fields; nonexistent id → 404 on GET, DELETE, PATCH; non-numeric id → 400 |
| Management            | `ownerCanEditMarkSoldAndDelete`               | Edit keeps image when none sent; sold listings leave Browse but stay in Mine; un-sell; delete |
| Ownership             | `nonOwnerIsRejectedWith403`                   | Second user can view but PUT / PATCH sold / DELETE → 403; listing unchanged |

## Manual end-to-end checks (real Tomcat + browser)

Run against the real server (`spring-boot:run`) and the Vite frontend.

| Check | Result |
|-------|--------|
| Register → log in through the UI | Pass |
| Duplicate email shows "An account with this email already exists" | Pass |
| Wrong password shows "Invalid email or password" | Pass |
| Create listing with image through the UI; lands on details with success message | Pass |
| Image served from `/uploads/...` and shown on cards and details | Pass |
| Search box (debounced) and category filter query the server; filters kept in URL | Pass |
| "No listings match" empty state | Pass |
| Edit price from My listings; existing image kept | Pass |
| Replace image via `PUT` (multipart) on real Tomcat; old file deleted | Pass |
| Mark as sold → badge, hidden from Browse, shown in My listings as Sold | Pass |
| Session survives a full page reload | Pass |
| Log out ends the server session (`/me` → 401 afterwards) and shows message | Pass |
| Session ended elsewhere → next action returns to login with "session has expired" | Pass |
| Deep link while logged out (`/listings/1`) → login → returns to `/listings/1` | Pass |
| Second user (Bob) on Alice's listing: no owner buttons; edit URL blocked; API → 403 for PUT/PATCH/DELETE | Pass |
| Missing listing `/listings/999` shows "Listing not found" | Pass |
| CORS preflight allows PATCH from `http://localhost:5173` | Pass |
| 6 MB upload rejected with "Image must be smaller than 5 MB" | Pass |
| Network tab: no password or hash in any response | Pass |
| Mobile-width layout (≤760px) | **Not yet checked visually.** Responsive CSS rules exist; check on a phone or in DevTools before the demo |

## Frontend static checks

`npm run typecheck`, `npm run lint`, `npm run build`: all pass.
