# PShop — Node.js + Express + TypeScript backend (`backend-ts`)

Converted from `server/` (Express JS) to Express + TypeScript.

## Run

```bash
cd backend-ts
npm install
cp .env.example config/.env   # fill in DB_URL, JWT secrets, Cloudinary, SMTP, Stripe
npm run dev                    # ts-node-dev src/server.ts (default :8000)
npm run build && npm start     # compiled output in dist/
```

## Structure (`src/`)

- `server.ts` / `app.ts` — entrypoint + Express app (CORS, cookies, `/api/v2/*` mounts).
- `controllers/` — 10 routers (`user`, `shop`, `product`, `event`, `coupon`,
  `payment`, `order`, `conversation`, `message`, `withdraw`), same routes as before.
- `models/` — 9 Mongoose models with `XxxDocument` interfaces.
- `middleware/` — `auth` (`isAuthenticated`/`isSeller`/`isAdmin`), `error`,
  `catchAsyncErrors`.
- `utils/` — `ErrorHandler`, `jwtToken`, `shopToken`, `sendMail`.
- `db/Database.ts`, `types/express.ts` (`AuthRequest`).

## Checks

```bash
npm run typecheck   # tsc --noEmit (clean)
```

## Notes / bugs fixed during migration

- `next(new ErrorHandler(x), 500)` (2-arg `next`) → `next(new ErrorHandler(x, 500))`.
- `ErrorHandler` status defaults to 500 when omitted.
- `event` controller referenced undefined `product` → uses `event`; loop condition
  `1 < ...` → `i < ...`; `event.remove()` (removed in Mongoose 7) → `event.deleteOne()`.
- Missing `currentYear` in shop activation email added.
- `jwt.sign`/`jwt.verify` given proper casts; Stripe client uses
  `new Stripe(secret, { apiVersion })`.
