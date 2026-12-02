# URL Shortener

A TypeScript URL shortener with anonymous links, user accounts, custom aliases, expiry, password protection, QR codes, dashboards and click analytics.

## Technology

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: Node.js, Express, TypeScript
- Database: MongoDB with Mongoose
- Authentication: JWT in HttpOnly cookies
- Security: bcryptjs, Helmet, CORS, route-scoped rate limiting
- QR codes: qrcode

## Architecture

`frontend/` contains the Next.js App Router application. `backend/` contains the Express API, Mongoose models and public redirect route. The frontend calls the backend with credentialed requests; the backend owns authentication, persistence, redirects and analytics.

## Structure

```text
backend/src/
  config/       environment, database, auth and rate limits
  middleware/   authentication and error handling
  models/       User, Url and Click schemas
  routes/       auth, URL, analytics, health and redirects
  utils/        redirect click metadata parsing
frontend/src/
  app/          home, auth, dashboard and protected-link pages
  components/   authentication, analytics and QR UI
backend/test/   HTTP checks and MongoDB integration tests
```

## Prerequisites

- Node.js 20+
- npm
- MongoDB 7+ locally, or a MongoDB Atlas cluster

### Local MongoDB

Install MongoDB Community Server, start the MongoDB service, and use:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/url-shortener
```

### MongoDB Atlas

Create a cluster and database user, allow the application IP in Network Access, and set the Atlas SRV connection string as `MONGODB_URI`. Never commit that value.

## Installation

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
```

Copy the example environment files and replace placeholders locally:

```bash
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env.local
```

Use a long random value for `JWT_SECRET`.

## Environment variables

Backend variables are documented in `backend/.env.example`: `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL`, `BACKEND_URL`, `NODE_ENV`, `PORT`, `RATE_LIMIT_WINDOW_MS`, `AUTH_RATE_LIMIT_MAX`, `SHORTEN_RATE_LIMIT_MAX`, `UNLOCK_RATE_LIMIT_MAX` and `MONGO_SERVER_SELECTION_TIMEOUT_MS`.

Frontend uses `NEXT_PUBLIC_API_URL` in `frontend/.env.example`.

## Run locally

```bash
npm run dev
```

Frontend: `http://localhost:3000`  
Backend: `http://localhost:5000`

For production builds and start:

```bash
npm run build
npm run start --prefix backend
npm run start --prefix frontend
```

The backend refuses to start in production without `MONGODB_URI` and `JWT_SECRET`. Its health endpoint returns `503` when MongoDB is disconnected.

## API overview

- `GET /api/health` — database-aware health check
- `POST /api/auth/register` — register and set auth cookie
- `POST /api/auth/login` — login and set auth cookie
- `GET /api/auth/me` — authenticated profile
- `POST /api/auth/logout` — clear auth cookie
- `POST /api/urls/shorten` — anonymous or authenticated URL creation
- `GET /api/urls` — authenticated, paginated URL list with search
- `DELETE /api/urls/:id` — delete an owned URL
- `POST /api/urls/:shortCode/unlock` — unlock a password-protected URL
- `GET /api/analytics/overview?days=7|30|90` — authenticated overview
- `GET /api/analytics/urls/:urlId?days=7|30|90` — authenticated URL analytics
- `GET /:shortCode` — public redirect

## Testing

Database-independent backend checks:

```bash
npm run test:unit
```

Real MongoDB integration tests use only `TEST_MONGODB_URI`, so they cannot touch the normal development database:

```bash
set TEST_MONGODB_URI=mongodb://127.0.0.1:27017/url-shortener-test
npm run test:integration
```

The integration suite clears only that isolated test database before and after its tests.

## Deployment preparation

Frontend deployment can use Vercel with `NEXT_PUBLIC_API_URL` set to the public backend API URL. Deploy the backend to a Node.js host with `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL`, `BACKEND_URL` and `NODE_ENV=production` configured.

For a separate frontend/backend deployment, use the exact frontend origin in `FRONTEND_URL`, keep cookies credentialed, and use HTTPS so the production auth cookie receives the `Secure` attribute.

No deployment has been performed by this project setup.

## Security and limitations

- Passwords and URL protection passwords are bcrypt-hashed.
- JWTs use HttpOnly, SameSite cookies and are not stored in localStorage.
- Redirect targets accept only HTTP and HTTPS URLs.
- No raw IP addresses are stored for analytics.
- Rate limits currently use process-local memory. Use a shared store such as Redis for multi-instance deployment.
- Country analytics remain empty unless a trusted geolocation service is configured.
