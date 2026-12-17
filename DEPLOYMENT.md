# NegoBid (`negobid.com`) — Zero-Spike Coolify & Hostinger VPS Deployment Guide

## 1. Database & Redis Isolation on Your Shared Hostinger VPS
1. Create a **separate PostgreSQL database** in Coolify (e.g. `negobid_prod`). Never point `NegoBid` to `MyAdsIndia`'s `DATABASE_URL`.
2. Point `REDIS_URL` to DB index `/2` (e.g. `redis://default:<password>@<redis-host>:6379/2`). In addition, `src/lib/redis.ts` automatically namespaces every key with `negobid:` so cache keys never collide.
3. Add Coolify Build Environment Variable:
   ```env
   NODE_OPTIONS=--max-old-space-size=1536
   ```

## 2. Fast Zero-CPU-Spike Deployment via GitHub Actions (Optional Pro Mode)
Notice `next.config.ts` already supports two modes automatically:
- **Direct Coolify VPS Build (Default):** Keeps `cpus: 1` so other sites on your VPS stay responsive.
- **GitHub Actions CI Build (`CI=true` + `DOCKER_STANDALONE=true`):** Uses all 4 GitHub runner CPU cores and emits a tiny standalone bundle (`~160 MB`), so your VPS spends **0% CPU** on builds.

To enable CI image pulls in Coolify:
1. Build with `DOCKER_STANDALONE=true` in GitHub Actions and push to `ghcr.io/<your-org>/negobid:latest`.
2. Point your Coolify Service to `ghcr.io/<your-org>/negobid:latest` and trigger Coolify's Deploy Webhook at the end of the GitHub Action.
