# WelthoPharma

WelthoPharma is a modern full-stack wellness commerce platform: React frontend, Express.js backend, and MongoDB data store. This README provides a production-focused audit, setup and deployment instructions, security notes, and troubleshooting guidance.

Contents
- Project overview
- Architecture & folder structure
- Features & user flows
- Known issues & recommended fixes
- Security review
- Performance & scalability notes
- Deployment checklist
- Local setup & troubleshooting

Project overview
----------------
WelthoPharma is an e-commerce platform for wellness products. Key capabilities:
- User authentication (OTP verification, password reset)
- Product catalog, product pages
- Shopping cart and checkout with Razorpay integration
- Order management and email notifications
- Admin dashboard for product/order/user management

Architecture & folder structure
------------------------------
Top-level folders:
- `backend/` — Express API, controllers, models, routes, utilities, and config.
- `frontend/` — React app (source in `src/`, production build in `build/`).
- Product images are stored in Cloudinary; local backend uploads are not used.

Important backend files:
- `backend/server.js` — Express app entry.
- `backend/config/db.js` — MongoDB connection logic.
- `backend/controllers/` — Business logic (auth, product, order, payment, analytics).
- `backend/models/` — Mongoose schemas: `User`, `Product`, `Cart`, `Payment`, `Order`, `Review`.
- `backend/utils/sendEmail.js` — Email sending via nodemailer.
- `backend/resetData.js`, `backend/seed.js` — initialization scripts for data.

Important frontend files:
- `frontend/src/` — React components and pages (Navbar, Footer, Home, Checkout, Admin pages).
- `frontend/public/index.html` — App shell and meta tags.

Features and user flows
-----------------------
- User registration: POST `/api/auth/register` creates user, sends OTP email.
- Email verification: POST `/api/auth/verify` validates OTP and activates account.
- Login: POST `/api/auth/login` returns JWT token.
- Password reset flow: request OTP -> verify/reset password.
- Product browsing: GET `/api/products`, product detail pages.
- Cart & checkout: authenticated cart API, server-side order creation POST `/api/orders`, payment via Razorpay (`/api/payment`).
- Admin: protected routes to manage products, orders, users, and view analytics.

Code audit summary (high level)
--------------------------------
I reviewed the codebase for architecture, security, and readiness for production. Key observations:

- Strengths:
  - Clear separation of controllers, models, and routes in backend.
  - Basic input validation for postal code and phone formats in controllers.
  - Email utilities using nodemailer with sensible timeouts.
  - Frontend is a standard React app with build artifacts present.

- Areas needing attention (detailed below):
  - Secrets management (envs) must be secured and not stored in repo.
  - Inconsistent branding strings (fixed earlier) and build artifacts still reference old name — rebuild required.
  - Frontend build outputs (`frontend/build/`) and sourcemaps contain old strings and should be regenerated after source changes.
  - Some controllers log or return raw error messages; sanitize outputs in production.
  - No rate limiting, brute-force protection, or request validation middleware detected.
  - File upload validation and storage hardening needs review.

Security issues and recommendations
---------------------------------
1) Secrets and env vars
  - Ensure `.env` is never checked into version control.
  - Use a secrets manager (AWS Secrets Manager, HashiCorp Vault, or cloud provider secrets) in production.
  - Enforce strong values for `JWT_SECRET`, `GMAIL_PASS`, `RAZORPAY_KEY_SECRET`.

2) Authentication & Authorization
  - JWT is used; ensure token expiry and rotation policies. Consider refresh tokens if long sessions required.
  - Protect admin routes with robust role checks and avoid trusting client role flags.
  - Implement account lockout after repeated failed login attempts.

3) Input validation & sanitization
  - Add request validation middleware (e.g., celebrate/Joi or express-validator) for all API endpoints.
  - Sanitize inputs to prevent injection attacks (Mongo injection via $ operators, XSS in HTML email templates).

4) Rate limiting & abuse prevention
  - Add rate limiting (e.g., express-rate-limit) on auth endpoints and critical APIs.
  - Add CAPTCHAs for suspicious or high-risk flows (registration, password reset) if needed.

5) File uploads
  - Product uploads are MIME- and signature-validated, kept in memory, and stored in Cloudinary.
  - Do not reintroduce local uploads into the webroot.

6) Email sending
  - Avoid leaking internal error messages in email failures. Use queued email sending with retry and alerting.

7) Logs & error handling
  - Do not expose stack traces or raw error messages in API responses in production. Use structured logging (winston/pino).
  - Centralize log shipping to a logging service (ELK/Datadog/Logflare).

Performance & scalability concerns
---------------------------------
- Database:
  - No connection pool tuning seen; ensure Mongoose options set for production (useUnifiedTopology etc.).
  - Indexes: verify indexes for frequent queries (products, users, orders) — add compound indexes where needed.

- Caching & static assets:
  - Use CDN for static frontend assets and product images.
  - Consider Redis for session caching, rate limiting, and cart persistence for scale.

- Background jobs:
  - Offload email sending, analytics aggregation, and heavy tasks to background worker (Bull/Redis, Sidekiq-like).

- Horizontal scaling:
  - The app is stateless aside from file storage and DB; design to scale with multiple node instances behind a load balancer.

Errors, logging and monitoring
-----------------------------
- Replace console.log/error with a logger that supports levels and structured fields.
- Implement health endpoints (`/healthz`) and readiness probes for container orchestration.
- Add error tracking (Sentry) for runtime exceptions.

Issues found (severity & recommended fix)
----------------------------------------
1) Missing request validation middleware (Critical)
  - Fix: Add schema validation middleware (express-validator or Joi) on all endpoints.

2) No rate limiting on auth endpoints (High)
  - Fix: Add express-rate-limit with sensible thresholds.

3) Raw error messages returned to clients (High)
  - Fix: Replace direct `error.message` responses with generic messages; log full error server-side.

4) Secrets in example or possibly committed files (High)
  - Fix: Audit repo for secrets, rotate any exposed keys, use secrets manager.

5) Frontend build folder contains outdated strings (Medium)
  - Fix: Rebuild frontend after source changes: `cd frontend && npm run build`.

6) Email templates include raw HTML building (Medium)
  - Fix: Move templates to dedicated files, escape user input, and use a templating engine if necessary.

7) No upload validation (Medium)
  - Fix: Add multer limits and MIME-type checks; use S3 with restricted access.

Production deployment checklist
------------------------------
Environment & secrets
- Use environment variables for all secrets; do not commit secrets.
- Required variables (example):
  - `PORT`, `MONGO_URI`, `JWT_SECRET`, `GMAIL_USER`, `GMAIL_PASS`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `FRONTEND_URL`, `NODE_ENV=production`.

Security & network
- Enforce HTTPS with TLS certs (Let's Encrypt or managed certs).
- Use web application firewall (WAF) if available.

Backups & DR
- Daily backups of MongoDB. Test restores regularly.
- Backup uploaded media (S3 lifecycle and versioning).

Monitoring & alerting
- Add metrics collection (Prometheus/Grafana or cloud metrics).
- Add error tracking (Sentry) and alerting on errors and high latency.

CI/CD and rollback
- Use automated pipelines to run tests, linting, and build artifacts.
- Deploy with immutable releases and a quick rollback plan (blue/green or canary).

Install, setup, build, and run (developer)
---------------------------------------
Prerequisites:
- Node.js 18+ (or the project-specified version)
- npm or yarn
- MongoDB (local or connection string)

Quick start (backend):
```
cd backend
cp .env.example .env
# Fill in .env values
npm install
npm run dev
```

Quick start (frontend):
```
cd frontend
npm install
npm start
```

Build for production:
```
cd frontend
npm run build

cd ../backend
NODE_ENV=production npm start
```

Troubleshooting
---------------
- If emails don't send: verify `GMAIL_USER`+`GMAIL_PASS`, consider OAuth2 for Gmail or use a transactional email provider (SendGrid/Mailgun).
- If OTP works locally but fails on Render with `connect ENETUNREACH ...:587`, check your Render plan first. Render free web services block outbound SMTP on ports `25`, `465`, and `587`, so Gmail SMTP will fail there. Use a paid Render instance or switch to an email API provider such as Resend, SendGrid, Mailgun, or Amazon SES.
- If DB connection fails: ensure `MONGO_URI` is reachable and whitelist application IP in DB provider.

Next steps (recommended roadmap)
--------------------------------
1. Add request validation, rate limiting, and centralized logging.
2. Configure Cloudinary cleanup and delivery policies for production.
3. Introduce background workers for emails and heavy tasks.
4. Add E2E tests and a CI pipeline that runs them.

-- End of audit README --
