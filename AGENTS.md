# NegoBid (`negobid.com`) — Project Agent Rules & Context

You are working on **NegoBid (`negobid.com`)**, a two-way Buyer Requirement Bidding (RFQ) and Verified Seller Business Negotiation Marketplace built for India first and designed for global expansion.

## Mandatory Guardrails
1. **Read Project Context First:** When starting a new feature or architectural task, review `docs/CONVERSATION_HANDOFF.md` and `docs/BUSINESS_AND_PRODUCT_BLUEPRINT.md` for full context on prior decisions.
2. **Strictly Two Listing Types:** Every marketplace listing (`Ad.listingType`) must remain strictly either:
   - `'BUYER_REQUIREMENT'` (Reverse-bidding RFQ with masked phone privacy `rfqPrivacyMode` until bid shortlist/award via `Bid`), OR
   - `'SELLER_BUSINESS'` (Interactive verified business storefront supporting inquiries, structured counter-offers, sample requests, and RFQ invitations).
3. **Database & Redis Isolation:**
   - Never copy `.env` or `DATABASE_URL` from `C:\Users\DELL\Desktop\Apps\MyAdsIndia`. `NegoBid` must always connect to its own isolated PostgreSQL database.
   - Preserve the `negobid:` key-prefix isolation in `src/lib/redis.ts` so shared Hostinger VPS Redis instances never collide with other sites.
4. **Shared VPS Build Safety:** Keep `cpus: 1` active for non-CI builds in `next.config.ts` so direct Coolify builds on the shared Hostinger VPS do not starve other running containers.
5. **Incremental Rollout:** Roll out new monetization or verification gates behind `SystemSetting` feature flags so early marketplace liquidity is never blocked unexpectedly.
