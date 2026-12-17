# NegoBid (`negobid.com`)

**Two-Way Buyer Requirement Bidding (RFQ) & Verified Business Negotiation Marketplace**  
Built for Indian MSMEs on Day 1 (INR, 15-char GSTIN, 36 States/200+ Cities) with Global Multi-Currency & Export readiness baked into the schema.

---

## Core Two-Way Architecture

NegoBid enforces **strictly two high-intent listing engines**:

1. **Engine 1 — Buyer Requirements (`listingType = 'BUYER_REQUIREMENT'`)**
   - Buyers post procurement requirements (Quantity, Unit, Min/Max Target Budget or *Open to Bids*, Delivery Timeline, Deadline, Optional GST-Only Seller requirement).
   - **Masked Phone Privacy (`rfqPrivacyMode = 'MASKED'`):** Buyer contact details remain hidden from public listings and competing sellers—eliminating spam calls.
   - **Structured Reverse Bidding (`Bid` model):** Verified sellers submit private commercial quotes (Unit Price, Total Value, MOQ, Delivery Days, GST %, Payment Terms, Sample Availability, Proposal Notes).
   - **Side-by-Side Bid Comparison Matrix:** Buyers sort bids by Lowest Price or Fastest Delivery, click **Shortlist & Unlock Chat** to open a deal-scoped negotiation room, or click **Award Deal & Generate PO** to create an instant printable **Proforma Deal Memo / Purchase Order** (`/dashboard/deals/[bidId]`).

2. **Engine 2 — Verified Seller Businesses (`listingType = 'SELLER_BUSINESS'`)**
   - Manufacturers, Wholesalers, Distributors, Exporters, and Service Agencies list interactive storefronts (Company Name, Business Role, GSTIN Trust Badge, MOQ, Lead Time, Monthly Capacity, Local/Pan-India/Global Export coverage).
   - **3-Tab Deal Room on Storefront:** Buyers can **Send Structured Counter-Offers** (Target Price, Quantity, Delivery Days, Payment Terms), **Ask Direct Inquiries**, **Request Samples**, or **Invite the Seller to Bid** on an active Buyer Requirement.

---

## Key Routes

- `/` — Two-Way Marketplace Hub (Dual Launchpad + Live Buyer RFQs + Verified Business Storefronts)
- `/requirements` — Live Buyer Requirements & Reverse Bidding Board
- `/businesses` — Verified Seller Businesses, Manufacturers & Agencies Directory
- `/post-free-ad` & `/dashboard/user/post` — Strictly Two-Mode Smart Posting Studio (`?type=BUYER_REQUIREMENT` | `?type=SELLER_BUSINESS`)
- `/ads/[slug]` — Dynamic Dual-Engine Detail Page (RFQ Bid Matrix / Seller Bid Form OR Business Storefront Negotiation Panel)
- `/dashboard/user/bids` — My Bids & RFQ Deal Center (Incoming quotes, submitted seller bids, won deals & bid credits)
- `/dashboard/deals/[bidId]` — Printable / PDF-Ready Proforma Deal Memo & Purchase Order
- `/dashboard/messages` — Deal-Scoped Negotiation Inbox

---

## Local Setup

1. Copy `.env.example` to `.env` and point `DATABASE_URL` to a **new dedicated PostgreSQL database** (never reuse `MyAdsIndia`'s live DB):
   ```bash
   cp .env.example .env
   ```
2. Push the Prisma schema to your new database:
   ```bash
   npx prisma db push
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

See `DEPLOYMENT.md` for shared Hostinger VPS + Coolify isolation (`REDIS_KEY_PREFIX="negobid:"`, `NODE_OPTIONS="--max-old-space-size=1536"`, and optional zero-CPU-spike CI builds).
