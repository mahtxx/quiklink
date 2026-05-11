# quiklink 🔗

> A fast, self-hosted URL shortener REST API — Express + SQLite, zero external services.

```bash
curl -X POST http://localhost:3000/api/links \
  -H "Content-Type: application/json" \
  -d '{"url":"https://github.com/mahtxx","title":"My GitHub"}'
# → { "code": "aB3kR2p", "short_url": "http://localhost:3000/aB3kR2p", ... }
```

---

## Stack

| Layer | Tech |
|-------|------|
| Server | Node.js + Express |
| Database | SQLite via `better-sqlite3` |
| ID generation | `nanoid` |
| Validation | `validator` |
| Rate limiting | `express-rate-limit` |

---

## Setup

```bash
git clone https://github.com/mahtxx/quiklink
cd quiklink
npm install
cp .env.example .env
npm start
```

The API is live at `http://localhost:3000`.

---

## API Reference

### `POST /api/links` — Create a short link

```json
{
  "url": "https://example.com/very/long/url",
  "title": "Optional display name",
  "custom_code": "my-link"
}
```

**Response `201`:**
```json
{
  "id": 1,
  "code": "aB3kR2p",
  "original": "https://example.com/very/long/url",
  "title": "Optional display name",
  "short_url": "http://localhost:3000/aB3kR2p",
  "clicks": 0,
  "created_at": "2025-01-01T12:00:00"
}
```

### `GET /api/links` — List all links

```
GET /api/links?limit=20&offset=0
GET /api/links?q=github        ← search by URL, title, or code
```

### `GET /api/links/:code` — Get link details

Returns metadata without incrementing the click count.

### `DELETE /api/links/:code` — Delete a link

Returns `204 No Content`.

### `GET /:code` — Redirect

Performs a `301` redirect to the original URL and increments the click counter.

---

## Project structure

```
quiklink/
├── src/
│   ├── index.js              ← server entry, middleware setup
│   ├── routes/
│   │   └── links.js          ← all /api/links endpoints
│   ├── middleware/
│   │   ├── validate.js       ← request body validation
│   │   └── errors.js         ← 404 + central error handler
│   └── db/
│       └── database.js       ← SQLite setup + repository functions
├── data/                     ← auto-created, holds quiklink.db
├── .env.example
└── package.json
```

---

## Rate limiting

100 requests per 15 minutes per IP address.
Adjust in `src/index.js` by changing `max` and `windowMs`.
