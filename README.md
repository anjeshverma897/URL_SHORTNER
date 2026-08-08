# Snip — MERN URL Shortener

A full-stack URL shortener built with MongoDB, Express, React, and Node.js.

## Features

- Shorten any valid URL to a short code (or a custom alias)
- Redirect from the short link to the original URL
- Click tracking (count + last-accessed time)
- Recent links list with delete
- Copy-to-clipboard for generated links

## Project structure

```
url-shortener-mern/
├── backend/
│   ├── controllers/urlController.js   # request handlers
│   ├── models/Url.js                  # Mongoose schema
│   ├── routes/url.js                  # API routes
│   ├── server.js                      # app entrypoint
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## Prerequisites

- Node.js 18+
- A MongoDB instance — either local (`mongod`) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

## Backend setup

```bash
cd backend
npm install
cp .env.example .env
# edit .env if your MongoDB URI / port differ from the defaults
npm run dev        # starts on http://localhost:5000 with nodemon
```

## Frontend setup

In a second terminal:

```bash
cd frontend
npm install
npm run dev         # starts on http://localhost:5173
```

The Vite dev server proxies `/api` requests to `http://localhost:5000`, so
the two apps talk to each other automatically in development — no CORS
config needed on the client side.

Open http://localhost:5173 in your browser.

## API reference

| Method | Endpoint              | Description                          |
|--------|------------------------|--------------------------------------|
| POST   | `/api/shorten`         | Body: `{ originalUrl, customAlias? }` → creates a short link |
| GET    | `/api/urls`            | Returns the 100 most recent links    |
| GET    | `/api/urls/:code/stats`| Stats for a single short link        |
| DELETE | `/api/urls/:code`      | Deletes a short link                 |
| GET    | `/:code`               | Redirects to the original URL, increments click count |

## Production build

```bash
cd frontend
npm run build        # outputs static files to frontend/dist
```

Serve `frontend/dist` with any static host (or add `express.static` to
`server.js`) and point `BASE_URL` in `backend/.env` at your deployed domain.

## Notes

- Short codes are 7 characters by default (`CODE_LENGTH` in `.env`), drawn
  from an alphabet that skips visually ambiguous characters (`0/O`, `1/l/I`).
- Custom aliases must be 3–20 characters: letters, numbers, `-`, `_`.
- `valid-url` rejects anything that isn't a well-formed `http(s)` URL before
  it's written to the database.
