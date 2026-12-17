export type SellerIdentityTier =
  | 'ADMIN'
  | 'MODERATOR'
  | 'BUSINESS_HUB'
  | 'PRO_SELLER'
  | 'SMART_SELLER'
  | 'FREE'

export interface SellerBadgeMeta {
  tier: SellerIdentityTier
  shortLabel: string
  fullLabel: string
  icon: string
  tagline: string
  pillBg: string
  pillBorder: string
  pillColor: string
  avatarGradient: string
}

export const SELLER_BADGE_MAP: Record<Exclude<SellerIdentityTier, 'FREE'>, SellerBadgeMeta> = {
  ADMIN: {
    tier: 'ADMIN',
    shortLabel: 'Official Admin',
    fullLabel: 'Official Admin · Verified',
    icon: '👑',
    tagline: 'Verified Official MyAdsIndia Administrator',
    pillBg: 'linear-gradient(135deg, rgba(245, 158, 11, 0.18) 0%, rgba(234, 88, 12, 0.16) 100%)',
    pillBorder: 'rgba(245, 158, 11, 0.5)',
    pillColor: '#b45309',
    avatarGradient: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
  },
  MODERATOR: {
    tier: 'MODERATOR',
    shortLabel: 'Verified Staff',
    fullLabel: 'Official Moderator · Verified',
    icon: '🛡️',
    tagline: 'Verified Marketplace Trust & Safety Staff',
    pillBg: 'linear-gradient(135deg, rgba(37, 99, 235, 0.14) 0%, rgba(124, 58, 237, 0.14) 100%)',
    pillBorder: 'rgba(59, 130, 246, 0.42)',
    pillColor: '#1d4ed8',
    avatarGradient: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
  },
  BUSINESS_HUB: {
    tier: 'BUSINESS_HUB',
    shortLabel: 'Business Hub',
    fullLabel: 'Verified Business Hub',
    icon: '🏢',
    tagline: 'Top-Tier Verified Commercial & Dealer Partner',
    pillBg: 'linear-gradient(135deg, rgba(124, 58, 237, 0.15) 0%, rgba(219, 39, 119, 0.12) 100%)',
    pillBorder: 'rgba(124, 58, 237, 0.42)',
    pillColor: '#6d28d9',
    avatarGradient: 'linear-gradient(135deg, #7c3aed 0%, #db2777 100%)',
  },
  PRO_SELLER: {
    tier: 'PRO_SELLER',
    shortLabel: 'Pro Seller',
    fullLabel: 'Verified Pro Seller',
    icon: '💎',
    tagline: 'Trusted High-Volume Pro Seller Member',
    pillBg: 'linear-gradient(135deg, rgba(249, 115, 22, 0.15) 0%, rgba(236, 72, 153, 0.12) 100%)',
    pillBorder: 'rgba(249, 115, 22, 0.42)',
    pillColor: '#c2410c',
    avatarGradient: 'linear-gradient(135deg, #f97316 0%, #db2777 100%)',
  },
  SMART_SELLER: {
    tier: 'SMART_SELLER',
    shortLabel: 'Smart Seller',
    fullLabel: 'Verified Smart Seller',
    icon: '⚡',
    tagline: 'Active Verified Smart Seller Member',
    pillBg: 'linear-gradient(135deg, rgba(2, 132, 199, 0.14) 0%, rgba(16, 185, 129, 0.12) 100%)',
    pillBorder: 'rgba(2, 132, 199, 0.38)',
    pillColor: '#0369a1',
    avatarGradient: 'linear-gradient(135deg, #0284c7 0%, #10b981 100%)',
  },
}

export function resolveSellerIdentityTier(
  role?: string | null,
  planKey?: string | null
): SellerIdentityTier {
  if (role === 'ADMIN') return 'ADMIN'
  if (role === 'MODERATOR') return 'MODERATOR'
  if (planKey === 'BUSINESS_HUB') return 'BUSINESS_HUB'
  if (planKey === 'PRO_SELLER') return 'PRO_SELLER'
  if (planKey === 'SMART_SELLER') return 'SMART_SELLER'
  if (role === 'PREMIUM') return 'PRO_SELLER'
  return 'FREE'
}

export function getSellerBadgeMeta(
  role?: string | null,
  planKey?: string | null
): SellerBadgeMeta | null {
  const tier = resolveSellerIdentityTier(role, planKey)
  if (tier === 'FREE') return null
  return SELLER_BADGE_MAP[tier]
}
