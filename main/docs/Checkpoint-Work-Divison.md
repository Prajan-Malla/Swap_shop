# Work Division and Checkpoints

We used **vertical slices**: each week both team members worked on the same
feature at the same time, Prajan on the backend and Mir on the frontend, and
integrated it end to end before moving on. Before coding each week, we agreed
on the API contract (fields, validation rules, response and error shapes).

| Week | Feature | Prajan (backend) | Mir (frontend) | Deliverable |
|------|---------|------------------|----------------|-------------|
| 1 · Oct 14 | Setup and authentication | Spring Boot and Maven project, PostgreSQL setup, register with BCrypt hashing, login | React project, layout and routing, register and login screens connected to the API | A student can register and log in; passwords are stored hashed |
| 2 · Oct 21 | Listing creation | `listings` table with an owner foreign key, seeded categories, `POST /api/listings` with validation and image upload | Create-listing form with image upload, success and inline errors | A logged-in student creates a listing with an image |
| 3 · Oct 27 | Browse, search, details | `GET /api/listings` with keyword and category, `GET /api/listings/{id}`, `GET /api/categories` | Browse screen with cards, search bar, category filter, details page | Browse, search, filter and open details |
| 4 · Nov 4 | Listing management and ownership | `PUT` / `DELETE /api/listings/{id}`, `PATCH /api/listings/{id}/sold`, 403 for non-owners | My Listings screen with edit, delete and mark-as-sold | Sellers manage their own listings; others are rejected |
| 5 · Nov 11 | Testing and demo | API tests: invalid input, unauthenticated access, ownership, missing IDs, password storage, image limits | UI checks: display, search and filter, error messages, logout, mobile width | Integrated system, documented tests and limitations, demo |

Results for Week 5 are in [TESTING.md](TESTING.md); limitations are in
[KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md).
