# NegoBid (`negobid.com`) — Full Conversation Handoff & Engineering Archive

- **Origin Conversation:** `c08ed919-5d11-40b1-a572-04456fdfb367` (*NegoBid.com Architecture & MVP*)
- **Domain Chosen:** **`negobid.com`** (India-first launch, global export & sourcing ready; pair with `negobid.in` 301 redirect)
- **Project Root:** `C:\Users\DELL\Desktop\Apps\NegoBid` (cleanly forked & refactored from `MyAdsIndia` without copying `MyAdsIndia`'s live `.env`)
- **Business & Financial Blueprint:** See [docs/BUSINESS_AND_PRODUCT_BLUEPRINT.md](./BUSINESS_AND_PRODUCT_BLUEPRINT.md)

---

## 1. Core Product Vision & Why NegoBid Exists

Traditional Indian B2B portals (IndiaMART, TradeIndia) sell a buyer's phone number simultaneously as a "Buy Lead" to 5–10+ sellers, flooding the buyer with spam calls while offering zero structured price/MOQ/delivery comparison, and frustrating sellers with dead leads and static brochure listings.

**NegoBid strictly enforces TWO high-intent listing types:**
1. **`BUYER_REQUIREMENT` (Engine 1 — Reverse Bidding / RFQ):**
   - Buyers post procurement requirements (Quantity, Unit, Min/Max Target Budget or *Open to Bids* ₹0, Delivery Timeline, Bid Deadline, optional GST-Only Seller requirement, optional reference images).
   - **Masked Phone Privacy (`rfqPrivacyMode = 'MASKED'` by default):** Buyer phone/WhatsApp is strictly hidden until the buyer clicks **Shortlist & Unlock Chat** or **Award Deal** on a specific seller's bid.
   - **Structured Bids (`Bid` table):** Sellers submit private commercial bids (Unit Price, Total Price, Currency, MOQ, Delivery Days, GST % Included, Payment Terms, Sample Available, Proposal Notes).
   - **Side-by-Side Bid Comparison Matrix & 1-Click PO:** Buyers sort incoming quotes by Lowest Price or Fastest Delivery, unlock deal-scoped chat, or award the deal to generate a printable **Proforma Deal Memo / Purchase Order** (`/dashboard/deals/[bidId]`).
2. **`SELLER_BUSINESS` (Engine 2 — Interactive Business Storefront):**
   - Manufacturers, Wholesalers, Distributors, Exporters, and Service Agencies list verified storefronts (Company Name, Business Role, 15-char GSTIN Badge, MOQ, Dispatch Lead Time, Monthly Capacity, Local/State/Pan-India/Global Export coverage).
   - **3-Tab Storefront Deal Room:** Buyers can send **Structured Counter-Offers** (Target Price + Quantity + Delivery Days + Payment Terms), **Ask Direct Inquiries**, **Request Trial Samples**, or **1-Click Invite Seller to Bid** on one of the buyer's active RFQs.

---

## 2. Database, Codebase & UI Architecture Implemented in v1

- **Stack:** Next.js 16.1.6 (App Router, Turbopack), React 19, TypeScript 5, Prisma 6, PostgreSQL, Redis (`ioredis` with in-memory fallback), Cloudinary, Razorpay, Resend.
- **Prisma Schema (`prisma/schema.prisma`):**
  - Extended `User` with `companyName`, `gstin`, `gstVerified`, `businessRole`, `businessType`, `countryCode`, `defaultCurrency`, `bidCredits` (default `25`), and `bids`.
  - Extended `Ad` with `listingType` (`BUYER_REQUIREMENT` | `SELLER_BUSINESS`), `countryCode`, `currencyCode`, RFQ columns (`quantity`, `unit`, `budgetMin`, `budgetMax`, `deadline`, `deliveryTimeline`, `rfqPrivacyMode`, `requireGstSeller`, `awardedBidId`, `bidCount`), and Storefront columns (`companyName`, `businessType`, `gstin`, `moq`, `moqUnit`, `supplyCapacity`, `leadTimeDays`, `serviceCoverage`, `allowNegotiation`, `allowSampleRequest`).
  - Added `Bid` model (`@@unique([adId, sellerId])`, `contactUnlocked`, `conversationId`, commercial terms).
  - Upgraded `Conversation` (`contextType`, `adId`, `bidId`, `dealStatus`) and `Message` (`inquiryType`, `offerQuantity`, `offerUnit`, `offerDeliveryDays`, `offerPaymentTerms`) so multiple deals between two businesses stay cleanly separated per listing.
- **Key New & Upgraded Files:**
  - `src/lib/negobid-meta.ts` — Domain constants, GSTIN validator/masker, multi-currency formatters (`INR`, `USD`, `AED`, `EUR`, `GBP`).
  - `src/app/actions/bidding.ts` — `submitOrUpdateBid`, `shortlistBidAndUnlockChat`, `awardBidDeal`, `rejectOrWithdrawBid`, `sendBusinessInquiry`, `inviteSellerToRfq`.
  - `src/app/actions/ad.ts` & `src/app/actions/chat.ts` — Two-way form persistence, photo-optional RFQs, deal-scoped threads.
  - `src/app/page.tsx` & `src/components/ad-card.tsx` — Royal Indigo + Emerald brand identity, dual-mode hero launchpad, live Buyer RFQ board preview, Verified Business showcase.
  - `src/app/requirements/page.tsx` — Live Buyer Requirements & Reverse Bidding Board (`/requirements`).
  - `src/app/businesses/page.tsx` — Verified Seller Businesses Directory (`/businesses`).
  - `src/app/post-free-ad/page.tsx` & `src/app/dashboard/user/post/page.tsx` — Strictly Two-Mode Smart Posting Studio (`?type=BUYER_REQUIREMENT` | `?type=SELLER_BUSINESS`).
  - `src/components/rfq-bidding-workspace.tsx` — Side-by-Side Buyer Bid Comparison Matrix + Seller Bid Form + Anonymized Competitor Activity strip.
  - `src/components/business-storefront-panel.tsx` — Storefront Capability Banner + 3-Tab Counter-Offer / Inquiry / Sample & RFQ-Invite room.
  - `src/app/dashboard/user/bids/page.tsx` — My Bids & RFQ Deal Center (`/dashboard/user/bids`).
  - `src/app/dashboard/deals/[bidId]/page.tsx` — Printable / PDF-ready Proforma Deal Memo & Purchase Order (`/dashboard/deals/[bidId]`).
  - `src/app/dashboard/messages/page.tsx` — Deal-scoped inbox showing RFQ/Business context & Deal PO links.

---

## 3. Infrastructure & Deployment Decisions (Hostinger VPS + Coolify)

- **4 GB Swap Enabled:** Already configured by the founder on both Hostinger VPSes (`vm.swappiness=10`), eliminating Linux OOM-killer crashes during `next build`.
- **Strict Isolation from `MyAdsIndia`:**
  1. Always use a **dedicated PostgreSQL database** (`negobid_db` / `negobid_prod`) in `.env` — never point `NegoBid` to `MyAdsIndia`'s `DATABASE_URL`.
  2. Point `REDIS_URL` to DB index `/2` AND rely on `src/lib/redis.ts`'s automatic `REDIS_KEY_PREFIX="negobid:"` namespace wrapper so cache keys never collide.
  3. Set Coolify Build Variable `NODE_OPTIONS=--max-old-space-size=1536`.
- **Fast Builds (`next.config.ts` & `DEPLOYMENT.md`):**
  - On direct VPS builds (`CI !== 'true'`), `cpus: 1` protects other live sites on the VPS.
  - On GitHub Actions CI builds (`CI=true` + `DOCKER_STANDALONE=true`), Next.js uses multi-core compilation + `output: 'standalone'` (`~160 MB` image) so Coolify deploys in seconds with 0% VPS build CPU.

---

## 4. Planned Next-Phase Features (Roll Out Incrementally)

The founder plans to add custom features gradually on top of this verified v1 base:
1. Connect fresh local/Coolify PostgreSQL DB (`npx prisma db push`) & custom NegoBid logo/favicon artwork.
2. Live GSTIN API verification (Sandbox.co.in / Cashfree) for automated `gstVerified` green badges.
3. WhatsApp Business API instant alerts when matching RFQs drop or bids get shortlisted.
4. Razorpay Bid Credit Packs & Verified Pro Seller subscriptions (toggleable via `negobid_enforce_bid_credits` in `SystemSetting`).
5. AI 1-line RFQ Requirement Expander & milestone/escrow workflows.
