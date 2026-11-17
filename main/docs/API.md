# REST API

Base URL: `http://localhost:8080`. All bodies are JSON unless noted.

**Authentication** uses a session cookie (`JSESSIONID`, HttpOnly, SameSite=Lax)
set by `POST /api/auth/login`. The frontend sends it with `credentials: "include"`.
Every endpoint except register, login, logout and `GET /uploads/**` requires login.

**Errors** always look like:

```json
{ "message": "Human-readable reason" }
```

| Status | Meaning                                                      |
|--------|--------------------------------------------------------------|
| 400    | Invalid input (missing field, bad price, unknown category, bad image) |
| 401    | Not logged in / session expired / wrong password             |
| 403    | Logged in, but not the owner of the listing                  |
| 404    | Listing does not exist                                       |
| 409    | Email already registered                                     |

---

## Auth

### `POST /api/auth/register`
```json
{ "name": "Alice", "email": "alice@uni.edu", "password": "password123" }
```
Rules: name required (≤100), valid email, password 8–72 characters. Email is
stored lowercase. Password is hashed with BCrypt.
→ `201 { "message", "id", "name", "email" }` · `400` · `409`

### `POST /api/auth/login`
```json
{ "email": "alice@uni.edu", "password": "password123" }
```
→ `200 { "message", "id", "name", "email" }` + session cookie · `401 Invalid email or password`

### `GET /api/auth/me`
Current user. The frontend calls this on page load to restore the session.
→ `200 { "message", "id", "name", "email" }` · `401`

### `POST /api/auth/logout`
Ends the session and clears the cookie. → `200 { "message": "Logged out" }`

---

## Categories

### `GET /api/categories`
→ `200 [ { "id": 1, "name": "Textbooks" }, ... ]` (10 seeded categories, in seed order)

---

## Listings

### Listing object
```json
{
  "id": 1,
  "title": "Calculus Textbook",
  "description": "Stewart 8th edition",
  "price": 45.00,
  "categoryId": 1,
  "categoryName": "Textbooks",
  "imagePath": "/uploads/3f2c...png",
  "status": "AVAILABLE",
  "ownerId": 1,
  "ownerName": "Alice",
  "ownerEmail": "alice@uni.edu",
  "ownedByCurrentUser": true,
  "createdAt": "2026-11-17T05:12:31.357"
}
```
`ownerEmail` is `null` in browse results; it is only returned on the details
endpoint and "mine", so buyers can contact the seller.
`imagePath` is relative; the full URL is `http://localhost:8080` + `imagePath`.

### `GET /api/listings?keyword=&categoryId=&page=0`
Browse/search **available** listings, newest first, 20 per page.
- `keyword` (optional): case-insensitive match on title **or** description
- `categoryId` (optional): combined with keyword using **AND**
- `page` (optional, default 0): must be ≥ 0

→ `200`
```json
{ "listings": [ ... ], "currentPage": 0, "hasMore": false, "totalCount": 3 }
```

### `GET /api/listings/mine`
All of the current user's listings (available **and** sold), newest first.
→ `200 [ listing, ... ]`

### `GET /api/listings/{id}`
→ `200 listing` · `404 Listing not found` (sold listings can still be opened)

### `POST /api/listings` (multipart/form-data)
| Field         | Rules                                              |
|---------------|----------------------------------------------------|
| `title`       | required, ≤150 chars                               |
| `description` | required, ≤2000 chars                              |
| `price`       | required, > 0, ≤ 99,999,999.99, max 2 decimals     |
| `categoryId`  | required, must exist                               |
| `image`       | required, JPEG/PNG/WebP, < 5 MB                    |

The image type is detected from the file's bytes, not its name or Content-Type.
The logged-in user becomes the owner.
→ `201 listing` · `400` · `401`

### `PUT /api/listings/{id}` (multipart/form-data) · owner only
Same fields as create; `image` is **optional**. Send it only to replace the
photo (the old file is deleted).
→ `200 listing` · `400` · `403` · `404`

### `PATCH /api/listings/{id}/sold` · owner only
Marks the listing sold. Optional body `{ "sold": false }` makes it available again.
→ `200 listing` · `403` · `404`

### `DELETE /api/listings/{id}` · owner only
Deletes the listing and its image file.
→ `200 { "message": "Listing deleted" }` · `403` · `404`

---

## Images

### `GET /uploads/{filename}`
Public (no login needed) so `<img>` tags work. Files are named with random UUIDs.
