# MERCHANT — Multi-Store E-Commerce SaaS Platform

MERCHANT is a full-stack, multi-tenant e-commerce SaaS platform where independent **Owners** can create and manage multiple branded storefronts, and **Customers** can shop across all stores with a unified cart, multi-store transactional checkout, and manual payment verification.

---

## Main Features

- **Role-Based Authentication:** Single registration and shared login supporting strictly two roles (`OWNER` and `CUSTOMER`) with `bcrypt` password hashing, JWT authentication, and protected routes.
- **Editorial Storefront:** Searchable marketplace homepage, category and store directories, individual store pages with banners/logos, product detail galleries, and responsive mobile/desktop layout.
- **Multi-Store Cart & Checkout:** Customers can add products from multiple independent stores into one cart, view store-grouped subtotals and shipping estimates, and complete checkout in one parent transaction.
- **Manual Payment Verification System:**
  - Checkout generates `PENDING` orders and `PENDING` payments with a 24-hour expiration window and payment instructions (`BANK_TRANSFER`, `VIRTUAL_ACCOUNT`, `EWALLET_MANUAL`).
  - Customers upload payment proof (`JPG`, `JPEG`, `PNG`, `WEBP`, `PDF`, max 5 MB) to transition status to `VERIFYING`.
  - Store owners review proofs in **Payment Verification**, approving or rejecting (with required reason) only the allocations belonging to their own stores.
  - Multi-store parent payments become `PAID` only after every store allocation is approved.
  - Chronological **Payment History** timeline tracks every status transition and rejection reason.
- **Separate Fulfillment Lifecycle:** Approving payment keeps fulfillment at `PENDING`; store owners independently advance fulfillment (`PENDING` → `PROCESSING` → `SHIPPED` → `DELIVERED` or `CANCELLED`) only after payment verification.
- **Owner Studio Dashboard:** KPI overview, multi-store CRUD with logo/banner uploads, product inventory CRUD, incoming order fulfillment management, and payment verification dashboard.

---

## Technology Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router DOM, Axios, Lucide React, React Context API
- **Backend:** Node.js, Express 5, TypeScript, JWT (`jsonwebtoken`), `bcrypt`, `zod`, `multer`, `cors`
- **Database:** MySQL 8+ (`mysql2/promise`) with normalized foreign keys, indexes, and `SELECT ... FOR UPDATE` transactions

---

## Architecture Overview

### Multi-Store Orders & Payment Allocation

When a customer checks out a cart containing items from multiple stores:
1. One parent record is created in `orders` (`status = 'PENDING'`) with shipping snapshot and totals.
2. One store-level order group is created per store in `store_orders` (`sub_order_number`, `status = 'PENDING'`).
3. Line items are recorded in `order_items` and product stock is atomically decremented inside a MySQL transaction.
4. One parent payment record is created in `payments` (`status = 'PENDING'`, `payment_reference`, 24h `expires_at`).
5. One `store_payment_verifications` allocation row is created per store (`allocated_amount`, `verification_status = 'PENDING'`).
6. Customer uploads are tracked in `payment_proofs`, and lifecycle events are logged in `payment_events`.

### Payment Verification Workflow

```text
CUSTOMER CHECKOUT (PENDING)
        │
        ▼
CUSTOMER TRANSFERS & UPLOADS PROOF (VERIFYING)
        │
        ▼
STORE OWNER REVIEWS IN PAYMENT VERIFICATION
        ├──► APPROVE (all store allocations approved ──► PAID; fulfillment stays PENDING)
        └──► REJECT (with reason ──► REJECTED ──► customer can resubmit proof)
```

---

## Project Structure

```text
MERCHANT/
├── client/                     # React 19 + Vite + TypeScript + Tailwind frontend
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── server/                     # Express + TypeScript REST API
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── server.ts
│   ├── .env.example
│   └── package.json
├── database/
│   ├── schema.sql              # Full normalized MySQL schema
│   ├── seed.sql                # Default product categories
│   └── migrations/
│       └── 001_manual_payment_verification.sql
├── .env.example
├── .gitignore
└── README.md
```

---

## Setup & Local Development

### 1. Database Setup (MySQL)

Create the database and a dedicated MySQL user:

```sql
CREATE DATABASE IF NOT EXISTS merchant_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'merchant_user'@'localhost' IDENTIFIED BY 'your_strong_password';
GRANT ALL PRIVILEGES ON merchant_db.* TO 'merchant_user'@'localhost';
FLUSH PRIVILEGES;
```

For a **fresh installation**, import the schema:

```bash
mysql -u merchant_user -p merchant_db < database/schema.sql
```

If upgrading from the initial schema, run the non-destructive migration:

```bash
mysql -u merchant_user -p merchant_db < database/migrations/001_manual_payment_verification.sql
```

### 2. Environment Configuration

Copy the environment templates and fill in your local values (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Required variables in `server/.env`:
- `PORT=3000`
- `NODE_ENV=development`
- `CLIENT_ORIGIN=http://localhost:5173`
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=merchant_db`
- `JWT_SECRET` (at least 16–32 random characters)
- `JWT_EXPIRES_IN=7d`

### 3. Backend Installation & Seeding

```bash
cd server
npm install
npm run seed
npm run dev
```

Demo accounts created by `npm run seed` (local demo only):
- **Owner:** `owner@merchant.demo` / `Merchant123!`
- **Customer:** `customer@merchant.demo` / `Merchant123!`

### 4. Frontend Installation & Running

In a second terminal:

```bash
cd client
npm install
npm run dev
```

- Frontend dev server: `http://localhost:5173`
- Backend API server: `http://localhost:3000`

### 5. Build Verification

```bash
cd server && npm run lint && npm run build
cd ../client && npm run lint && npm run build
```

---

## API Overview

| Domain | Endpoints |
| :--- | :--- |
| **Health** | `GET /health`, `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| **Storefront** | `GET /api/categories`, `GET /api/stores`, `GET /api/stores/:slugOrId`, `GET /api/products`, `GET /api/products/:id` |
| **Customer Cart** | `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:itemId`, `DELETE /api/cart/items/:itemId`, `DELETE /api/cart` |
| **Customer Checkout & Orders** | `GET /api/addresses`, `POST /api/addresses`, `DELETE /api/addresses/:id`, `POST /api/orders/checkout`, `GET /api/orders`, `GET /api/orders/:orderId` |
| **Customer Payments** | `GET /api/payments/order/:orderId`, `GET /api/payments/order/:orderId/history`, `POST /api/payments/order/:orderId/proof`, `GET /api/payments/proofs/:proofId/file` |
| **Owner Studio** | `GET /api/owner/dashboard`, CRUD `/api/owner/stores`, CRUD `/api/owner/products`, `GET /api/owner/orders`, `GET /api/owner/orders/:storeOrderId`, `PATCH /api/owner/orders/:storeOrderId/status`, `POST /api/uploads/image` |
| **Owner Payment Verification** | `GET /api/owner/payments`, `GET /api/owner/payments/:verificationId`, `POST /api/owner/payments/:verificationId/approve`, `POST /api/owner/payments/:verificationId/reject` |
