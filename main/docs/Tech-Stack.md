# Tech Stack & Architecture

## Architecture

```
┌──────────────────────┐   HTTP/JSON + session cookie   ┌─────────────────────────┐   JDBC   ┌────────────┐
│ React + TypeScript   │ ─────────────────────────────▶ │ Spring Boot REST API     │ ───────▶ │ PostgreSQL │
│ (Vite dev server)    │ ◀───────────────────────────── │ (embedded Tomcat)        │          │            │
└──────────────────────┘                                 │  Security → Controller →│          └────────────┘
                                                         │  Service → Repository   │
                                                         │  uploads/ (images)      │
                                                         └─────────────────────────┘
```

The browser never talks to the database. All validation and ownership checks
happen on the server; the frontend repeats the simple checks only for faster
feedback.

## Components

| Component         | Technology                                   |
|-------------------|----------------------------------------------|
| Frontend          | React 19 with TypeScript                     |
| Routing           | React Router 7                               |
| Build tool        | Vite                                         |
| Styling           | Hand-written CSS (`App.css`). The plan listed Tailwind; the team kept the existing CSS design. |
| Backend           | Java 21 + Spring Boot 4                      |
| Security          | Spring Security (session auth, BCrypt)       |
| Persistence       | Spring Data JPA / Hibernate                  |
| Build             | Maven (wrapper included)                     |
| Web server        | Tomcat, embedded in Spring Boot              |
| Database          | PostgreSQL (H2 for tests)                    |
| Version control   | Git / GitHub                                 |

## Backend layers

- **SecurityConfig**: which routes need login, CORS, JSON 401/403 responses, logout.
- **Controllers**: map HTTP to service calls; no business logic.
- **ListingService**: field validation, owner assignment, and `requireOwner()`,
  which every edit/delete/sold call goes through (403 for non-owners).
- **ImageStorageService**: checks size and real file type (magic bytes), stores
  with a UUID filename, deletes replaced/deleted images.
- **ApiExceptionHandler**: turns every error into `{"message": "..."}`.

## Database design

```
users                        categories                 listings
─────────────────────        ──────────────────         ─────────────────────────────────
id          BIGSERIAL PK     id    BIGSERIAL PK         id           BIGSERIAL PK
name        VARCHAR NOT NULL name  VARCHAR UNIQUE       title        VARCHAR(255) NOT NULL
email       VARCHAR UNIQUE                              description  VARCHAR(2000) NOT NULL
password    VARCHAR (BCrypt)                            price        NUMERIC(10,2) NOT NULL
                                                        category_id  FK → categories.id
                                                        user_id      FK → users.id (owner)
                                                        image_path   VARCHAR
                                                        status       VARCHAR(20) AVAILABLE|SOLD
                                                        created_at   TIMESTAMP NOT NULL
```

- One user owns many listings; one category has many listings.
- Categories are seeded on startup by `CategorySeeder` (Textbooks, Electronics,
  Furniture, Clothing, School Supplies, Dorm Items, Appliances, Books & Media,
  Sports, Other).
- Schema is managed by Hibernate (`ddl-auto=update`).
