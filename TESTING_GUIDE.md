# TESTING_GUIDE for WelthoPharma

This testing guide covers functional, API, database, authentication, UI responsiveness, accessibility, error and edge-case testing for production readiness.

Structure
- Test matrix: feature -> test cases
- For each test case: ID, Steps, Expected result, Priority

Conventions
- `Critical`: Blocks production usage, must pass.
- `High`: Important security or data integrity issues.
- `Medium`: Functional but may degrade UX.
- `Low`: Cosmetic or enhancement.

1) Authentication & Authorization
--------------------------------
- AUTH-001 (Critical): Register user with valid data
  - Steps: POST `/api/auth/register` with name, email, password. Check email sent (OTP).
  - Expected: 201 response, message indicates OTP sent, DB user created with `isVerified=false`.

- AUTH-002 (Critical): Verify OTP flow
  - Steps: POST `/api/auth/verify` with email and OTP.
  - Expected: 200 and token returned, `isVerified=true` in DB.

- AUTH-003 (High): Login before verification
  - Steps: POST `/api/auth/login` for unverified user.
  - Expected: 403 with informative message.

- AUTH-004 (High): Brute-force login attempts
  - Steps: Attempt 10 failed logins quickly.
  - Expected: After threshold (configurable), IP/account blocked; 429 or similar.

- AUTH-005 (Critical): JWT authentication enforcement on protected routes
  - Steps: Call protected endpoints without token / with expired token / with malformed token.
  - Expected: 401 for missing/invalid/expired tokens; 200 for valid.

2) Password reset
------------------
- PWD-001 (High): Request password reset
  - Steps: POST `/api/auth/request-reset` with registered email.
  - Expected: 200 and email with OTP sent; DB contains resetOtpCode and expiry.

- PWD-002 (High): Reset with invalid/expired OTP
  - Steps: POST `/api/auth/reset` with expired or wrong OTP.
  - Expected: 400 with OTP expired or invalid message.

3) Products & Catalog
----------------------
- PROD-001 (Critical): Get products list
  - Steps: GET `/api/products`.
  - Expected: 200 and array of products, pagination if implemented.

- PROD-002 (Medium): Product creation (admin only)
  - Steps: POST `/api/products` with admin token.
  - Expected: 201, product persisted, indexable by GET requests.

4) Cart & Checkout
-------------------
- CHECKOUT-001 (Critical): Create an order (bypass mode)
  - Steps: As logged-in user, POST `/api/orders` with valid address and items when Razorpay not configured.
  - Expected: 201, order saved, stock counts reduced accordingly.

- CHECKOUT-002 (Critical): Razorpay flow
  - Steps: Complete normal payment flow end-to-end in staging with Razorpay keys.
  - Expected: Payment verified, order saved, payment id recorded.

- CHECKOUT-003 (High): Insufficient stock
  - Steps: Attempt to order more than available stock.
  - Expected: 400 with helpful message; DB no changes to stock.

5) Orders & Admin
-----------------
- ORDER-001 (High): Admin fetch all orders
  - Steps: GET `/api/orders` with admin token.
  - Expected: 200 with order list.

- ORDER-002 (Medium): Update order status
  - Steps: PUT `/api/orders/:id` to change status.
  - Expected: 200 and status updated.

6) Emails
---------
- EMAIL-001 (High): OTP email content sanitization
  - Steps: Trigger OTP email with a name containing HTML.
  - Expected: Email displays escaped content, no injected HTML executed.

7) Database & Data Integrity
----------------------------
- DB-001 (Critical): Migrations and indexes
  - Steps: Inspect collections for missing indexes (e.g., email on users, product id lookups).
  - Expected: Indexes exist for frequent queries; unique index on `email`.

- DB-002 (High): Race conditions on stock decrement
  - Steps: Concurrent order creation reducing last units.
  - Expected: Transactions or adequate checks prevent overselling.

8) Frontend UI & Responsiveness
-------------------------------
- UI-001 (Medium): Responsive layout checks
  - Steps: View major pages at multiple viewport widths (mobile, tablet, desktop).
  - Expected: No layout breakage; forms usable on all sizes.

- UI-002 (Low): Accessibility checks
  - Steps: Run Lighthouse accessibility audit; check keyboard navigation and ARIA labels.
  - Expected: No critical a11y failures.

9) Browser compatibility
------------------------
- BROWSE-001 (Medium): Chrome/Firefox/Safari tests
  - Steps: Smoke test primary flows on latest browsers.
  - Expected: Functional parity across browsers.

10) Security & Penetration
--------------------------
- SEC-001 (Critical): SQL/NoSQL injection attempts
  - Steps: Pass payloads with `$ne`, `$gt` into query params.
  - Expected: Sanitized and rejected; no data leakage.

- SEC-002 (High): File upload malicious content
  - Steps: Upload `.js` or an HTML file disguised as image.
  - Expected: Rejected by server; no executable files in uploads.

11) Performance & Load
-----------------------
- PERF-001 (High): Load test product listing and checkout
  - Steps: Run k6 or JMeter to simulate concurrent users (100-1000) hitting product listing and checkout.
  - Expected: App remains responsive; DB connection pool not exhausted.

12) Edge Cases & Error Handling
------------------------------
- EDGE-001 (Medium): Missing fields
  - Steps: Submit forms with missing required fields.
  - Expected: 400 with clear validation errors.

- EDGE-002 (Medium): Long input fields
  - Steps: Submit unusually long strings for names and addresses.
  - Expected: Input truncated or rejected if exceeding limits; no DB overflow.

Reporting and automation
- Automate tests via CI using Jest for unit tests and Cypress for E2E.
- Run security scans (`npm audit`, Snyk) and report in CI.

-- End of TESTING_GUIDE --
