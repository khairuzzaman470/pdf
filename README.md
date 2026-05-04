# PDF SaaS (Smallpdf-like)

## Local development

### 1) Backend

1. Copy env:

- `server/.env.example` -> `server/.env`

2. Install + run:

- `npm install`
- `npm run dev`

Backend runs at `http://localhost:5000`.

### 2) Frontend

1. Copy env:

- `client/.env.example` -> `client/.env`

2. Install + run:

- `npm install`
- `npm start`

Frontend runs at `http://localhost:3000`.

## Stripe setup

- Create a Stripe Product + **Recurring Price**
- Put the price id into `STRIPE_PRICE_ID`

### Webhook

In Stripe Dashboard, add an endpoint:

- URL (local): `http://localhost:5000/api/stripe/webhook`

Listen to events:

- `checkout.session.completed`
- `customer.subscription.deleted`

Copy the webhook signing secret into `STRIPE_WEBHOOK_SECRET`.

## Credits / Plans

- `free`: 5 credits by default, 1 credit per tool invocation
- `pro`: unlimited (server sets credits to a high value and skips charging)

## PDF processing notes

- Merge / Split / Rotate / Watermark: implemented using `pdf-lib`.
- Compress:
  - Uses Ghostscript if `GS_PATH` configured, otherwise does a basic re-save.
- Protect / Unlock:
  - Requires `qpdf` installed and `QPDF_PATH` configured.

## Deployment

### MongoDB Atlas

- Create cluster, add user, allow IPs
- Use the connection string for `MONGO_URI`

### Backend (Render / VPS)

- Set environment variables from `server/.env.example`
- Ensure `CORS_ORIGIN` and `CLIENT_BASE_URL` match your frontend domain
- Ensure HTTPS in production (Render/Vercel provide this)

### Frontend (Vercel)

- Set `REACT_APP_API_BASE_URL` to your backend base API, e.g.
  - `https://api.yourdomain.com/api`

### Stripe in production

- Update webhook endpoint to production URL:
  - `https://api.yourdomain.com/api/stripe/webhook`

## Project structure

- `server/` Express + Mongo + Stripe + PDF routes
- `client/` React dashboard
# pdf
# pdf
