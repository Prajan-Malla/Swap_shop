# Swap Shop: Student Marketplace

A web app where university students buy and sell used items within their campus.
Students create an account, post listings with a photo, browse/search/filter by
category, view listing details, and manage their own listings (edit, delete,
mark as sold). Only the seller can change a listing; the server enforces this.

```
Browser (React + TypeScript)  →  Spring Boot REST API  →  PostgreSQL
        localhost:5173                localhost:8080        localhost:5432
```

| Part      | Tech                                                         | Folder      |
|-----------|--------------------------------------------------------------|-------------|
| Frontend  | React 19, TypeScript, Vite, React Router, hand-written CSS   | `frontend/` |
| Backend   | Java 21, Spring Boot 4, Spring Security, Spring Data JPA, Maven (embedded Tomcat) | `backend/` |
| Database  | PostgreSQL (H2 in-memory for automated tests)                | n/a         |

More docs:
- [docs/API.md](docs/API.md): every endpoint, request and response
- [docs/Tech-Stack.md](docs/Tech-Stack.md): architecture and database design
- [docs/TESTING.md](docs/TESTING.md): automated and manual test results
- [docs/KNOWN-LIMITATIONS.md](docs/KNOWN-LIMITATIONS.md): what v1 does not do

---

## Setup

### Prerequisites
- **Java 21** (JDK). Maven is *not* needed; use the included `mvnw` wrapper.
- **Node.js 20+** and npm.
- **PostgreSQL 15+** running locally.

### 1. Database
Create the database once (psql, pgAdmin, or any client):

```sql
CREATE DATABASE swap_shop;
```

Tables are created automatically on first start (`spring.jpa.hibernate.ddl-auto=update`),
and the 10 categories are seeded automatically.

### 2. Backend
```bash
cd backend
cp application-local.properties.example application-local.properties
# edit application-local.properties and set your PostgreSQL password
./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run
```

The API runs at <http://localhost:8080>. `application-local.properties` is
git-ignored, so **passwords never go into Git**. Settings can also come from
environment variables:

| Variable               | Default                                       |
|------------------------|-----------------------------------------------|
| `DB_URL`               | `jdbc:postgresql://localhost:5432/swap_shop`  |
| `DB_USERNAME`          | `postgres`                                    |
| `DB_PASSWORD`          | *(empty)*                                     |
| `UPLOAD_DIR`           | `uploads` (relative to `backend/`)            |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173`                       |

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. To point at a different API, copy `.env.example`
to `.env.local` and set `VITE_API_BASE_URL`.

### Demo without PostgreSQL
For a quick demo on a machine without PostgreSQL, run the backend against an
in-memory H2 database. Data is lost when it stops:

```bash
cd backend
./mvnw spring-boot:run -Dspring-boot.run.useTestClasspath=true "-Dspring-boot.run.arguments=--spring.datasource.url=jdbc:h2:mem:demo;MODE=PostgreSQL;DB_CLOSE_DELAY=-1 --spring.datasource.username=sa --spring.datasource.password= --spring.jpa.hibernate.ddl-auto=create-drop --app.upload-dir=target/demo-uploads"
```

---

## Running the tests

```bash
cd backend && ./mvnw test          # 14 API integration tests (uses H2, no PostgreSQL needed)
cd frontend && npm run typecheck && npm run lint && npm run build
```

---

## Demo script (Definition of Completion)

1. **Register** as Alice, then **log in**.
2. **Sell an item** with a photo, e.g. "Calculus Textbook", Textbooks, $45.
3. **Browse**, **search** "calculus", **filter** by Textbooks.
4. Open the **listing details** page.
5. From **My listings**, **edit** the price, then **mark as sold**. It disappears from Browse.
6. **Log out**, register/log in as Bob, open Alice's listing: no Edit/Delete/Sold
   controls, and `/listings/<id>/edit` says *You can only edit your own listings*.
   The API also rejects the change with **403** (see `nonOwnerIsRejectedWith403` in the tests).

---

## Project structure

```
backend/src/main/java/com/swap_shop/swap_shop_backend/
  config/       SecurityConfig (auth rules, CORS, JSON 401/403, logout), CategorySeeder
  controller/   AuthController, ListingController, CategoryController
  service/      UserService, ListingService (validation + ownership), ImageStorageService
  repository/   Spring Data repositories (+ search specifications)
  entity/       User, Listing, Category, AvailabilityStatus
  dto/          RegisterRequest, LoginRequest, ListingResponse
  exception/    ApiExceptionHandler (every error → {"message": "..."})
backend/src/test/   ApiIntegrationTests (Week 5 checklist)

frontend/src/
  api.ts            typed API client
  types.ts          shared types
  auth/             AuthProvider + useAuth (session restore, logout, expiry)
  components/       Layout, RequireAuth/PublicOnly, ListingCard, ListingForm, Notice
  pages/            AuthPage, BrowsePage, ListingDetailsPage, CreateListingPage,
                    EditListingPage, MyListingsPage
```
