'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import AdCard from '@/components/ad-card'
import { slugify } from '@/lib/seo'
import {
    HOT_BROWSE_TOPICS,
    PUBLIC_AD_COUNT_THRESHOLD,
    type RankedSidebarCategory,
} from '@/lib/categories-data'
import styles from '@/app/home.module.css'

const QUICK_CATEGORY_FILTERS = [
    { key: 'ALL', label: '🔥 All Latest' },
    { key: 'Real Estate', label: '🏠 Real Estate' },
    { key: 'Vehicles', label: '🚗 Cars & Vehicles' },
    { key: 'Jobs', label: '💼 Jobs' },
    { key: 'Bikes & Scooters', label: '🏍️ Bikes' },
    { key: 'Mobiles', label: '📱 Mobiles' },
    { key: 'Business', label: '🏪 Shops & Business' },
    { key: 'Electronics', label: '💻 Electronics' },
    { key: 'Furniture', label: '🛋️ Furniture' },
]

export default function HomeFeaturedListings({
    ads,
    categories = [],
    totalAds = 0,
}: {
    ads: any[]
    categories?: RankedSidebarCategory[]
    totalAds?: number
}) {
    const [activeCat, setActiveCat] = useState<string>('ALL')
    const [showAllSidebarCats, setShowAllSidebarCats] = useState(false)
    const showPublicCounts = totalAds >= PUBLIC_AD_COUNT_THRESHOLD

    const filteredAds = useMemo(() => {
        if (activeCat === 'ALL') return ads
        return ads.filter(
            a => a.category && a.category.trim().toLowerCase() === activeCat.toLowerCase()
        )
    }, [ads, activeCat])

    const visibleSidebarCats = showAllSidebarCats
        ? categories
        : categories.slice(0, 10)

    const adCount = filteredAds.length
    const isAllTab = activeCat === 'ALL'
    const limit4Col = isAllTab && adCount >= 4 ? Math.floor(adCount / 4) * 4 : adCount
    const limit3Col = isAllTab && adCount >= 3 ? Math.floor(adCount / 3) * 3 : adCount
    const limit2Col = isAllTab && adCount >= 2 ? Math.floor(adCount / 2) * 2 : adCount

    return (
        <div className={styles.homeMarketplaceShell}>
            {/* ── Left-Side Category & Hot Topics Bar (Desktop / Laptop) ── */}
            <aside className={styles.homeLeftSidebar} aria-label="Marketplace Categories and Hot Topics">
                <div className={styles.homeSidebarCard}>
                    <div className={styles.homeSidebarHeader}>
                        <span className={styles.homeSidebarTitle}>📂 Top Categories</span>
                        <Link href="/ads" className={styles.homeSidebarAllLink}>
                            All &rarr;
                        </Link>
                    </div>

                    <nav className={styles.homeCatList} aria-label="Browse Categories">
                        <Link
                            href="/ads"
                            className={`${styles.homeCatItem} ${styles.homeCatItemAll}`}
                        >
                            <span className={styles.homeCatIcon}>🌐</span>
                            <span className={styles.homeCatLabel}>All Marketplace Ads</span>
                            {showPublicCounts && totalAds > 0 && (
                                <span className={styles.homeCatCount}>{totalAds}</span>
                            )}
                        </Link>

                        {visibleSidebarCats.map((cat, idx) => {
                            const isHotFlagship =
                                cat.name === 'Real Estate' ||
                                cat.name === 'Vehicles' ||
                                cat.name === 'Jobs' ||
                                (idx < 3 && cat.count > 0)

                            return (
                                <Link
                                    key={cat.name}
                                    href={`/ads/category/${slugify(cat.name)}`}
                                    className={`${styles.homeCatItem} ${
                                        isHotFlagship ? styles.homeCatItemHot : ''
                                    }`}
                                >
                                    <span className={styles.homeCatIcon}>{cat.icon}</span>
                                    <span className={styles.homeCatLabel}>
                                        {cat.displayLabel || cat.name}
                                    </span>
                                    <span className={styles.homeCatMeta}>
                                        {isHotFlagship && (
                                            <span className={styles.homeHotBadge}>HOT</span>
                                        )}
                                        {showPublicCounts && cat.count > 0 && (
                                            <span className={styles.homeCatCount}>{cat.count}</span>
                                        )}
                                    </span>
                                </Link>
                            )
                        })}
                    </nav>

                    {categories.length > 10 && (
                        <button
                            type="button"
                            onClick={() => setShowAllSidebarCats(prev => !prev)}
                            className={styles.homeShowMoreCatsBtn}
                        >
                            {showAllSidebarCats
                                ? 'Show Top 10 Categories ↑'
                                : `+ Show All ${categories.length} Categories ↓`}
                        </button>
                    )}

                    {/* Highlighted Hot Topics Quick-Browse Card */}
                    <div className={styles.homeHotTopicsBox}>
                        <div className={styles.homeHotTopicsHeader}>
                            <span className={styles.homeHotTopicsTitle}>🔥 Hot Topics</span>
                            <span className={styles.homeHotTopicsSub}>Easy Browse</span>
                        </div>
                        <div className={styles.homeHotTopicsWrap}>
                            {HOT_BROWSE_TOPICS.map(topic => (
                                <Link
                                    key={topic.id}
                                    href={topic.href}
                                    className={`${styles.homeHotTopicPill} ${
                                        topic.isTop ? styles.homeHotTopicPillStar : ''
                                    }`}
                                >
                                    <span aria-hidden="true">{topic.icon}</span>
                                    <span>{topic.label}</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </aside>

            {/* ── Main Right Listings Feed ── */}
            <div className={styles.homeMainListings}>
                {/* Mobile / Tablet Quick Hot Topics Strip (Shown when Left Sidebar is hidden on <= 920px) */}
                <div className={styles.homeMobileHotStrip} aria-label="Hot Topics Quick Browse">
                    <span className={styles.homeMobileHotLabel}>🔥 Hot:</span>
                    {HOT_BROWSE_TOPICS.map(topic => (
                        <Link
                            key={topic.id}
                            href={topic.href}
                            className={styles.homeMobileHotPill}
                        >
                            <span aria-hidden="true">{topic.icon}</span>
                            <span>{topic.label}</span>
                        </Link>
                    ))}
                </div>

                {/* Instant Category Filter Ribbon */}
                <div
                    role="tablist"
                    aria-label="Filter latest listings by category"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        overflowX: 'auto',
                        scrollbarWidth: 'none',
                        WebkitOverflowScrolling: 'touch',
                        paddingBottom: '0.35rem',
                        marginBottom: '1rem',
                    }}
                >
                    {QUICK_CATEGORY_FILTERS.map(tab => {
                        const active = activeCat === tab.key
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setActiveCat(tab.key)}
                                style={{
                                    padding: '0.42rem 0.88rem',
                                    borderRadius: '999px',
                                    fontSize: '0.8rem',
                                    fontWeight: 800,
                                    whiteSpace: 'nowrap',
                                    flexShrink: 0,
                                    cursor: 'pointer',
                                    border: active
                                        ? '1.5px solid transparent'
                                        : '1px solid hsl(var(--border))',
                                    background: active
                                        ? 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)'
                                        : 'hsl(var(--bg-card))',
                                    color: active ? '#ffffff' : 'hsl(var(--text-secondary))',
                                    boxShadow: active ? '0 4px 12px hsl(var(--primary) / 0.28)' : 'none',
                                    transition: 'all 0.16s ease',
                                }}
                            >
                                {tab.label}
                            </button>
                        )
                    })}
                </div>

                {ads.length === 0 ? (
                    <div className={styles.emptyState}>
                        <span className={styles.emptyEmoji}>📭</span>
                        <h3>No ads yet</h3>
                        <p>Be the first to post a free ad on MyAdsIndia!</p>
                        <Link href="/dashboard/user/post" className="btn btn-primary">
                            Post Free Ad
                        </Link>
                    </div>
                ) : filteredAds.length === 0 ? (
                    <div
                        style={{
                            padding: '2.25rem 1.25rem',
                            textAlign: 'center',
                            borderRadius: '18px',
                            background: 'hsl(var(--bg-card))',
                            border: '1px solid hsl(var(--border))',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '0.65rem',
                        }}
                    >
                        <span style={{ fontSize: '2rem' }}>📦</span>
                        <div style={{ fontWeight: 850, fontSize: '1rem', color: 'hsl(var(--text-primary))' }}>
                            No recent {activeCat} ads in the latest 25 feed
                        </div>
                        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--muted)' }}>
                            Browse the full {activeCat} directory or post a free {activeCat} listing!
                        </p>
                        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '0.2rem' }}>
                            <Link
                                href={`/ads/category/${slugify(activeCat)}`}
                                className="btn btn-secondary btn-sm"
                                style={{ borderRadius: '999px', fontWeight: 800 }}
                            >
                                Browse All {activeCat} Ads &rarr;
                            </Link>
                            <Link
                                href="/dashboard/user/post"
                                className="btn btn-primary btn-sm"
                                style={{ borderRadius: '999px', fontWeight: 850 }}
                            >
                                + Post Free {activeCat} Ad
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className={styles.adGridWithSidebar}>
                        {filteredAds.map((ad, i) => {
                            const slotClasses = [
                                styles.adGridSlot,
                                i >= limit4Col ? styles.hideOnSidebar4Col : '',
                                i >= limit3Col ? styles.hideOnSidebar3Col : '',
                                i >= limit2Col ? styles.hideOn2Col : '',
                            ]
                                .filter(Boolean)
                                .join(' ')

                            return (
                                <div key={ad.id} className={slotClasses}>
                                    <AdCard ad={ad} index={i} />
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}
