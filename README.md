# Nexus Multi-Vendor Marketplace (MVM) Platform

A high-performance, full-stack, role-based multi-vendor marketplace platform. Built using **React + Vite** for a modern, responsive frontend and **Express + TSX** for a secure REST API backend, incorporating robust file-based dynamic database persistence.

🎨 **Development App URL**: https://ais-dev-e74ssdqio2lsywpmrpusoy-949001062761.asia-southeast1.run.app
📦 **Container Port**: 3000 (Exposed via Reverse Proxy)

---

## 🚀 Key Architectural Highlights

*   **Express + Vite Integration**: Custom unified `server.ts` entry point running Vite middleware during development and compiled static assets in production.
*   **Zero-Dependency Cryptography Security**: Cryptographic session hashing (PBKDF2 SHA-512) and JWT token validation implemented purely using Node's standard `crypto` module.
*   **Dynamic Local File DB (`db.json`)**: Persistent, indexing database module storing records in `/data/marketplace_db.json`. Seeds realistic starting mock objects on startup.
*   **Rigorous Form Validations**: Real-time evaluation of price ranges, inventory stocking limits, correct URLs, shipping properties, and authentication patterns.

---

## 👥 Unified Role-Based Portals

Nexus partitions user directories into three active access systems:

### 1. 🛒 Customer/Buyer Portal
*   **Browsing Catalog**: Live keyword search and categories routing filters (Handmade Crafts, Home Decor, Apparel, Tech).
*   **Product Drawer & Cart**: Incremental quantity sliders with live shop stock restrictions, sliding cart cabinets, and checkout transitions.
*   **Checkout & Swipe Simulator**: Shipping forms synchronized with a tactile credit card swipe simulator. Decrements vendor stock and saves orders.
*   **Fulfillment History**: Track tracking IDs and shipping milestones (`pending` ➜ `processing` ➜ `shipped` ➜ `delivered` ➜ `cancelled`).
*   **In-App Messenger**: Direct messaging with any vendor. Users can send inquiries linked directly to specific products.

### 2. 🏪 merchant/Vendor Dashboard
*   **Analytical Stats**: Graphic business indexes reporting shop net sales, shipments count, catalog totals, and low-stock alarms.
*   **Custom SVG Business Chart**: Responsive, hover-enabled weekly margins sales progression bar graph.
*   **Listing Workbench**: Create new products with beautiful images, categories, and descriptions, or edit and delete existing ones.
*   **Order fulfillment portal**: Progression controls specific to that vendor's items. Payout yields calculations are automatically filtered.
*   **Conversational Client Support Inbox**: Chat with customers with instant unread indicators.
*   **Profile Parameter Configuration**: Modify Shop Name and branding bio tags securely.

### 3. 🛡️ Root Admin Control Deck
*   **Platform Overview**: Read cumulative platform-wide stats (Net Revenue, active Vendors, Buyers count, global catalog).
*   **Operational Ledgers logs**: Full logbook showing recent orders, buyer names, payouts, and creation times.
*   **Product Overseer**: Delete or ban any product in the system violating conditions under regulatory mandates.

---

## 🛠️ Secure REST API Design

Nexus exposes fine-grained, secure endpoints prefixed under `/api`:

### Authentication (`/api/auth/*`)
*   `POST /auth/register`: Create customer or vendor. Validates emails.
*   `POST /auth/login`: Issue secure JWT tokens.
*   `GET /auth/me`: Confirm session validity.

### Catalog (`/api/products/*`)
*   `GET /products`: Filter products by keyword or category.
*   `POST /products`: Vendor-isolated creator method.
*   `PUT /products/:id`: Update descriptions, stock, or price.
*   `DELETE /products/:id`: Authoritative vendor/admin removal method.

### Purchase Pipeline (`/api/orders/*`)
*   `POST /orders`: Checkout items. Verifies product stock.
*   `GET /orders`: Fetch order history filtered by role.
*   `PUT /orders/:id/status`: Progress fulfillment status.
*   `PUT /orders/:id/payment`: Authorize credit card swipe simulator.

### Dialog Messaging (`/api/conversations/*`, `/api/messages/*`)
*   `GET /conversations`: Retrieve active channels with last message snippets and unread counters.
*   `GET /conversations/:id/messages`: View chat records and reset unread counts.
*   `POST /messages`: Send direct support messages.

---

## 📦 Local Workspace Setup & Building

To run the full-stack server locally:

```bash
# Install dependencies
npm install

# Run the dev ecosystem (starts Express + Vite on Port 3000)
npm run dev

# Compile the platform (Bundles client files & esbuilds Express router to CommonJS)
npm run build

# Start production server
npm run start
```
