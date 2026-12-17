import prisma from '@/lib/prisma'
import {
    createCategory,
    updateCategory,
    deleteCategory,
    updateCategorySubcategories,
} from '@/app/actions/admin'
import { CATEGORIES as DEFAULT_CATEGORIES, slugify } from '@/lib/seo'
import { CATEGORIES_DATA, getCategoryMeta } from '@/lib/categories-data'
import { indianStates } from '@/lib/india-data'
import { revalidatePath } from 'next/cache'
import ConfirmSubmitButton from '@/components/admin/confirm-submit-button'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function CategoriesPage({
    searchParams,
}: {
    searchParams?: Promise<{ search?: string; section?: string }>
}) {
    const params = searchParams ? await searchParams : {}
    const search = params.search || ''
    const section = params.section || 'categories'

    let categories: any[] = []
    const countMap: Record<string, number> = {}
    const stateCountMap: Record<string, number> = {}
    let topCities: { city: string; state: string | null; count: number }[] = []
    let customSubcategoriesMap: Record<string, string[]> = {}

    try {
        const [dbCategories, adCounts, stateCounts, cityGroups, subSetting] = await Promise.all([
            prisma.category.findMany({
                where: search
                    ? {
                          name: { contains: search, mode: 'insensitive' },
                      }
                    : undefined,
                orderBy: { name: 'asc' },
            }),
            prisma.ad.groupBy({
                by: ['category'],
                where: { status: { not: 'TRASHED' } },
                _count: { id: true },
            }),
            prisma.ad.groupBy({
                by: ['state'],
                where: { state: { not: null }, status: { not: 'TRASHED' } },
                _count: { id: true },
            }),
            prisma.ad.groupBy({
                by: ['city', 'state'],
                where: { city: { not: null }, status: { not: 'TRASHED' } },
                _count: { id: true },
                orderBy: { _count: { id: 'desc' } },
                take: 36,
            }),
            prisma.systemSetting.findUnique({
                where: { key: 'custom_subcategories_json' },
            }),
        ])

        categories = dbCategories || []
        adCounts.forEach(item => {
            countMap[item.category] = item._count.id
        })
        stateCounts.forEach(item => {
            if (item.state) stateCountMap[item.state] = item._count.id
        })
        topCities = (cityGroups || [])
            .filter(c => c.city && c.city.trim().toLowerCase() !== 'all india')
            .map(c => ({
                city: c.city!,
                state: c.state,
                count: c._count.id,
            }))

        if (subSetting?.value) {
            try {
                customSubcategoriesMap = JSON.parse(subSetting.value)
            } catch {
                customSubcategoriesMap = {}
            }
        }
    } catch (err) {
        console.error('Error fetching taxonomy & location data in CategoriesPage:', err)
    }

    const activeStatesWithAds = Object.entries(stateCountMap).filter(
        ([k, v]) => v > 0 && k.trim().toLowerCase() !== 'all india'
    ).length
    const allIndiaAdsCount = stateCountMap['All India'] || 0
    const normalizedSearch = search.trim().toLowerCase()
    const filteredCities = normalizedSearch
        ? topCities.filter(
              c =>
                  c.city.toLowerCase().includes(normalizedSearch) ||
                  (c.state || '').toLowerCase().includes(normalizedSearch)
          )
        : topCities
    const filteredStates = normalizedSearch
        ? indianStates.filter(s => s.name.toLowerCase().includes(normalizedSearch))
        : indianStates
    const totalSubcategoriesCount = CATEGORIES_DATA.reduce(
        (acc, c) => acc + ((customSubcategoriesMap[c.name] || c.subcategories)?.length || 0),
        0
    )

    return (
        <div className="animate-slide-up admin-page-stack">
            {/* Executive Header Banner */}
            <div className="admin-exec-header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                        <div
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.4rem',
                                padding: '0.18rem 0.65rem',
                                borderRadius: '9999px',
                                background: 'hsl(var(--primary) / 0.14)',
                                color: 'hsl(var(--primary))',
                                fontSize: '0.72rem',
                                fontWeight: 850,
                                marginBottom: '0.35rem',
                            }}
                        >
                            <span>🏷️</span>
                            <span>Taxonomy &amp; Location Directory</span>
                        </div>
                        <h1 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.7rem)', fontWeight: 900, marginBottom: '0.18rem', letterSpacing: '-0.03em', color: 'hsl(var(--text-primary))' }}>
                            Categories, Subcategories &amp; Cities
                        </h1>
                        <p style={{ color: 'var(--muted)', fontSize: '0.82rem', margin: 0 }}>
                            Manage marketplace categories, customize subcategories &amp; monitor active listings across 36 States and Cities
                        </p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        <Link
                            href="/dashboard/admin/images"
                            className="btn btn-primary btn-sm"
                            style={{ fontWeight: 850, borderRadius: '10px' }}
                        >
                            🖼️ Manage Category Images &amp; AI Studio
                        </Link>
                        {categories.length === 0 && !search && (
                            <form
                                action={async () => {
                                    'use server'
                                    for (const catName of DEFAULT_CATEGORIES) {
                                        await createCategory(catName)
                                    }
                                    revalidatePath('/dashboard/admin/categories')
                                }}
                            >
                                <button type="submit" className="btn btn-secondary btn-sm" style={{ fontWeight: 800, borderRadius: '10px' }}>
                                    ⚡ Sync Default Categories ({DEFAULT_CATEGORIES.length})
                                </button>
                            </form>
                        )}

                        <form action="/dashboard/admin/categories" style={{ display: 'flex', gap: '0.4rem', width: '100%', maxWidth: '290px' }}>
                            <input type="hidden" name="section" value={section} />
                            <input
                                name="search"
                                type="text"
                                defaultValue={search}
                                placeholder="Search categories..."
                                style={{
                                    padding: '0.5rem 0.85rem',
                                    fontSize: '0.84rem',
                                    flex: 1,
                                    minWidth: 0,
                                    borderRadius: '10px',
                                    border: '1.5px solid hsl(var(--border))',
                                    background: 'hsl(var(--bg-card))',
                                }}
                            />
                            <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '0.5rem 0.95rem', flexShrink: 0, borderRadius: '10px', fontWeight: 800 }}>
                                Search
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* 4-KPI Taxonomy & Geo Summary */}
            <div className="admin-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: 0 }}>
                <Link href="/dashboard/admin/categories?section=categories" className="admin-kpi-card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">📁 Primary Categories</span>
                    <span className="stat-val" style={{ color: 'hsl(var(--primary))' }}>{categories.length || DEFAULT_CATEGORIES.length}</span>
                    <span className="stat-sub">{categories.length > 0 ? 'Synced in database' : 'Using built-in defaults'}</span>
                </Link>

                <Link href="/dashboard/admin/categories?section=subcategories" className="admin-kpi-card kpi-purple" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">🗂️ Subcategories</span>
                    <span className="stat-val" style={{ color: '#8b5cf6' }}>{totalSubcategoriesCount}</span>
                    <span className="stat-sub">Across {CATEGORIES_DATA.length} category groups</span>
                </Link>

                <Link href="/dashboard/admin/categories?section=locations" className="admin-kpi-card kpi-green" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">🗺️ Indian States &amp; UTs</span>
                    <span className="stat-val" style={{ color: 'hsl(142 70% 38%)' }}>36</span>
                    <span className="stat-sub">{activeStatesWithAds} states currently have ads</span>
                </Link>

                <Link href="/dashboard/admin/categories?section=locations" className="admin-kpi-card kpi-blue" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">🏙️ Active Cities</span>
                    <span className="stat-val" style={{ color: '#2563eb' }}>{topCities.length}</span>
                    <span className="stat-sub">Live SEO city landing pages</span>
                </Link>
            </div>

            {/* Section Switcher Tabs */}
            <div className="tabs-row" style={{ marginBottom: 0, width: '100%' }}>
                <Link
                    href="/dashboard/admin/categories?section=categories"
                    className={`tab-btn ${section === 'categories' ? 'tab-btn-active' : ''}`}
                >
                    <span>📁</span>
                    <span>Categories ({categories.length || DEFAULT_CATEGORIES.length})</span>
                </Link>
                <Link
                    href="/dashboard/admin/categories?section=subcategories"
                    className={`tab-btn ${section === 'subcategories' ? 'tab-btn-active' : ''}`}
                >
                    <span>🗂️</span>
                    <span>Subcategories ({CATEGORIES_DATA.length} Groups)</span>
                </Link>
                <Link
                    href="/dashboard/admin/categories?section=locations"
                    className={`tab-btn ${section === 'locations' ? 'tab-btn-active' : ''}`}
                >
                    <span>📍</span>
                    <span>Locations (36 States &amp; Cities)</span>
                </Link>
            </div>

            {/* ── TAB 1: CATEGORIES ── */}
            {section === 'categories' && (
                <div className="dashboard-grid" style={{ marginTop: 0 }}>
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <h2 style={{ fontSize: '1.15rem', fontWeight: 850, margin: 0 }}>Active Categories</h2>
                                <span className="badge badge-primary" style={{ fontSize: '0.72rem', padding: '0.12rem 0.45rem' }}>
                                    {categories.length}
                                </span>
                            </div>
                            {search && (
                                <Link href="/dashboard/admin/categories" className="btn btn-ghost btn-sm" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                                    ✕ Clear Filter
                                </Link>
                            )}
                        </div>

                        {categories.length === 0 ? (
                            <div className="admin-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                                <div>
                                    <h3 style={{ fontSize: '1rem', fontWeight: 850, margin: '0 0 0.25rem 0' }}>
                                        ⚡ Active Built-In Marketplace Categories ({DEFAULT_CATEGORIES.length})
                                    </h3>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--muted)', margin: 0 }}>
                                        The marketplace is currently serving your {DEFAULT_CATEGORIES.length} built-in default categories. Click <strong>&quot;⚡ Sync Default Categories&quot;</strong> above to copy them into PostgreSQL for custom renaming or deletion.
                                    </p>
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                                    {DEFAULT_CATEGORIES.map(catName => {
                                        const meta = getCategoryMeta(catName)
                                        const adCount = countMap[catName] || 0
                                        return (
                                            <Link
                                                key={catName}
                                                href={`/ads/category/${slugify(catName)}`}
                                                target="_blank"
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '0.4rem',
                                                    padding: '0.35rem 0.75rem',
                                                    borderRadius: '999px',
                                                    background: 'hsl(var(--bg-surface))',
                                                    border: '1px solid hsl(var(--border))',
                                                    fontSize: '0.78rem',
                                                    fontWeight: 750,
                                                    textDecoration: 'none',
                                                }}
                                            >
                                                <span>{meta.icon}</span>
                                                <span>{catName}</span>
                                                <span style={{ color: 'hsl(var(--primary))', fontWeight: 850 }}>({adCount})</span>
                                            </Link>
                                        )
                                    })}
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="table-wrap admin-desktop-table" style={{ marginBottom: 0 }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                        <thead>
                                            <tr className="table-header">
                                                <th className="table-cell" style={{ fontWeight: 800 }}>Category Name</th>
                                                <th className="table-cell" style={{ fontWeight: 800 }}>Slug URL</th>
                                                <th className="table-cell" style={{ fontWeight: 800 }}>Listings</th>
                                                <th className="table-cell" style={{ fontWeight: 800, textAlign: 'right' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {categories.map(cat => {
                                                const adCount = countMap[cat.name] || 0
                                                const meta = getCategoryMeta(cat.name)
                                                return (
                                                    <tr key={cat.id} className="table-row">
                                                        <td className="table-cell" style={{ fontWeight: 750 }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                                                                <span
                                                                    style={{
                                                                        width: '28px',
                                                                        height: '28px',
                                                                        borderRadius: '7px',
                                                                        background: 'hsl(var(--primary) / 0.1)',
                                                                        display: 'inline-flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                        fontSize: '0.95rem',
                                                                    }}
                                                                >
                                                                    {meta.icon}
                                                                </span>
                                                                <span>{cat.name}</span>
                                                            </div>
                                                        </td>
                                                        <td className="table-cell" style={{ color: 'var(--muted)', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                                                            <Link
                                                                href={`/ads/category/${cat.slug}`}
                                                                target="_blank"
                                                                style={{
                                                                    background: 'hsl(var(--bg-surface))',
                                                                    padding: '0.18rem 0.5rem',
                                                                    borderRadius: '6px',
                                                                    border: '1px solid hsl(var(--border))',
                                                                    color: 'inherit',
                                                                    textDecoration: 'none',
                                                                }}
                                                            >
                                                                /ads/category/{cat.slug}
                                                            </Link>
                                                        </td>
                                                        <td className="table-cell">
                                                            <Link
                                                                href={`/dashboard/moderator?tab=all&q=${encodeURIComponent(cat.name)}`}
                                                                className="badge"
                                                                style={{
                                                                    fontSize: '0.72rem',
                                                                    fontWeight: 800,
                                                                    padding: '0.14rem 0.52rem',
                                                                    background: adCount > 0 ? 'hsl(140 70% 45% / 0.12)' : 'hsl(var(--bg-surface))',
                                                                    color: adCount > 0 ? 'hsl(140 70% 35%)' : 'var(--muted)',
                                                                    borderRadius: '9999px',
                                                                    textDecoration: 'none',
                                                                }}
                                                            >
                                                                {adCount} {adCount === 1 ? 'Ad' : 'Ads'}
                                                            </Link>
                                                        </td>
                                                        <td className="table-cell" style={{ textAlign: 'right' }}>
                                                            <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
                                                                <form
                                                                    action={async formData => {
                                                                        'use server'
                                                                        const newName = formData.get('name') as string
                                                                        if (newName && newName !== cat.name) {
                                                                            await updateCategory(cat.id, newName)
                                                                        }
                                                                    }}
                                                                    style={{ display: 'inline-flex', gap: '0.3rem' }}
                                                                >
                                                                    <input
                                                                        type="text"
                                                                        name="name"
                                                                        defaultValue={cat.name}
                                                                        style={{
                                                                            padding: '0.32rem 0.55rem',
                                                                            fontSize: '0.8rem',
                                                                            borderRadius: '8px',
                                                                            border: '1.5px solid hsl(var(--border))',
                                                                            width: '135px',
                                                                            fontWeight: 650,
                                                                        }}
                                                                    />
                                                                    <button type="submit" className="btn btn-sm btn-secondary" style={{ padding: '0.32rem 0.6rem', fontSize: '0.75rem', fontWeight: 800 }} title="Rename Category">
                                                                        ✏️
                                                                    </button>
                                                                </form>

                                                                <form action={deleteCategory.bind(null, cat.id)}>
                                                                    <ConfirmSubmitButton
                                                                        confirmMessage={`Delete category "${cat.name}"? Existing ads in this category will remain, but the category will be removed from the database list.`}
                                                                        className="btn btn-sm"
                                                                        title="Delete Category"
                                                                        style={{
                                                                            background: 'hsl(var(--danger) / 0.1)',
                                                                            color: 'var(--admin-red)',
                                                                            border: '1.5px solid hsl(var(--danger) / 0.25)',
                                                                            padding: '0.32rem 0.6rem',
                                                                            fontSize: '0.75rem',
                                                                            fontWeight: 800,
                                                                        }}
                                                                        pendingLabel="..."
                                                                    >
                                                                        🗑️
                                                                    </ConfirmSubmitButton>
                                                                </form>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="admin-mobile-cards">
                                    {categories.map(cat => {
                                        const adCount = countMap[cat.name] || 0
                                        const meta = getCategoryMeta(cat.name)
                                        return (
                                            <div key={cat.id} className="admin-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, fontSize: '0.9rem' }}>
                                                        <span>{meta.icon}</span>
                                                        <span>{cat.name}</span>
                                                    </div>
                                                    <Link href={`/dashboard/moderator?tab=all&q=${encodeURIComponent(cat.name)}`} className="badge badge-primary" style={{ fontSize: '0.7rem', textDecoration: 'none' }}>
                                                        {adCount} Ads
                                                    </Link>
                                                </div>
                                                <form
                                                    action={async formData => {
                                                        'use server'
                                                        const newName = formData.get('name') as string
                                                        if (newName && newName !== cat.name) {
                                                            await updateCategory(cat.id, newName)
                                                        }
                                                    }}
                                                    style={{ display: 'flex', gap: '0.4rem' }}
                                                >
                                                    <input type="text" name="name" defaultValue={cat.name} style={{ flex: 1, minWidth: 0, borderRadius: '8px' }} />
                                                    <button type="submit" className="btn btn-sm btn-secondary" style={{ fontWeight: 800 }}>Save</button>
                                                </form>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.4rem', borderTop: '1px solid hsl(var(--border) / 0.7)' }}>
                                                    <Link href={`/ads/category/${cat.slug}`} target="_blank" style={{ fontSize: '0.75rem', color: 'hsl(var(--primary))', fontWeight: 750 }}>
                                                        /ads/category/{cat.slug} ↗
                                                    </Link>
                                                    <form action={deleteCategory.bind(null, cat.id)}>
                                                        <ConfirmSubmitButton
                                                            confirmMessage={`Delete category "${cat.name}"?`}
                                                            className="btn btn-sm"
                                                            style={{ background: 'hsl(var(--danger) / 0.1)', color: 'var(--admin-red)', border: '1px solid hsl(var(--danger) / 0.25)', padding: '0.3rem 0.65rem', fontSize: '0.74rem', fontWeight: 800 }}
                                                            pendingLabel="..."
                                                        >
                                                            🗑️ Delete
                                                        </ConfirmSubmitButton>
                                                    </form>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Add Category Card */}
                    <div className="admin-panel" style={{ alignSelf: 'start' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.35rem' }}>
                            <span>✨</span>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 850, margin: 0 }}>Add New Category</h3>
                        </div>
                        <p style={{ fontSize: '0.82rem', color: 'var(--muted)', margin: '0 0 1.25rem 0', lineHeight: 1.45 }}>
                            Created categories become immediately available in seller forms, search filters, and navigation menus.
                        </p>
                        <form
                            action={async formData => {
                                'use server'
                                const name = formData.get('name') as string
                                await createCategory(name)
                            }}
                        >
                            <div style={{ marginBottom: '1.25rem' }}>
                                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 750, color: 'hsl(var(--text-secondary))', marginBottom: '0.45rem' }}>
                                    Category Name
                                </label>
                                <input
                                    name="name"
                                    type="text"
                                    placeholder="e.g. Solar Energy, Handloom, Agro Equipment"
                                    required
                                    style={{ padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-md)', border: '1.5px solid hsl(var(--border))' }}
                                />
                            </div>
                            <button type="submit" className="btn btn-primary" style={{ width: '100%', fontWeight: 800, padding: '0.65rem', borderRadius: 'var(--radius-md)' }}>
                                + Add Category
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* ── TAB 2: SUBCATEGORIES MANAGEMENT ── */}
            {section === 'subcategories' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))', gap: '0.9rem' }}>
                    {CATEGORIES_DATA.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase())).map(cat => {
                        const activeSubs = customSubcategoriesMap[cat.name] || cat.subcategories
                        return (
                            <div key={cat.name} className="admin-panel">
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <span style={{ fontSize: '1.25rem' }}>{cat.icon}</span>
                                        <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 850 }}>{cat.name}</h3>
                                    </div>
                                    <span className="badge badge-primary" style={{ fontSize: '0.68rem' }}>
                                        {activeSubs.length} Subcategories
                                    </span>
                                </div>

                                <form action={updateCategorySubcategories}>
                                    <input type="hidden" name="categoryName" value={cat.name} />
                                    <label style={{ display: 'block', fontSize: '0.74rem', color: 'var(--muted)', fontWeight: 700, marginBottom: '0.3rem' }}>
                                        Subcategories (Comma-separated):
                                    </label>
                                    <textarea
                                        name="subcategories"
                                        rows={2}
                                        defaultValue={activeSubs.join(', ')}
                                        style={{
                                            width: '100%',
                                            padding: '0.5rem 0.65rem',
                                            fontSize: '0.8rem',
                                            borderRadius: 'var(--radius-sm)',
                                            border: '1px solid hsl(var(--border))',
                                            marginBottom: '0.55rem',
                                            background: 'hsl(var(--bg-surface))',
                                            color: 'hsl(var(--text-primary))',
                                        }}
                                    />
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Link
                                            href={`/ads/category/${slugify(cat.name)}`}
                                            target="_blank"
                                            style={{ fontSize: '0.75rem', fontWeight: 700, color: 'hsl(var(--primary))' }}
                                        >
                                            View Category Page &rarr;
                                        </Link>
                                        <button type="submit" className="btn btn-secondary btn-sm" style={{ fontSize: '0.75rem', fontWeight: 800, padding: '0.3rem 0.75rem' }}>
                                            Save Subcategories
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* ── TAB 3: LOCATIONS (STATES & CITIES) ── */}
            {section === 'locations' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                    {/* Most Active Cities */}
                    <div className="admin-panel">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.35rem' }}>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 850, margin: 0 }}>
                                🏙️ Most Active Cities ({filteredCities.length})
                            </h2>
                            {allIndiaAdsCount > 0 && (
                                <Link
                                    href="/dashboard/moderator?tab=all&q=All%20India"
                                    className="badge badge-primary"
                                    style={{ fontSize: '0.72rem', fontWeight: 800, textDecoration: 'none' }}
                                >
                                    🇮🇳 Pan-India (All Over India): {allIndiaAdsCount} {allIndiaAdsCount === 1 ? 'Ad' : 'Ads'}
                                </Link>
                            )}
                        </div>
                        <p style={{ fontSize: '0.82rem', color: 'var(--muted)', margin: '0 0 1rem 0' }}>
                            Cities with published advertisements. Click any city to manage its listings or preview the live SEO city landing page.
                        </p>
                        {filteredCities.length === 0 ? (
                            <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                                {normalizedSearch ? `No active cities matching "${search}".` : 'No city-level listings recorded yet.'}
                            </p>
                        ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.75rem' }}>
                                {filteredCities.map(item => (
                                    <div
                                        key={`${item.city}-${item.state}`}
                                        style={{
                                            padding: '0.75rem 0.9rem',
                                            borderRadius: 'var(--radius-md)',
                                            background: 'hsl(var(--bg-surface))',
                                            border: '1px solid hsl(var(--border))',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                        }}
                                    >
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontWeight: 800, fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                📍 {item.city}
                                            </div>
                                            <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>{item.state || 'India'}</div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            <Link
                                                href={`/dashboard/moderator?tab=all&q=${encodeURIComponent(item.city)}`}
                                                className="badge badge-primary"
                                                style={{ fontSize: '0.7rem', textDecoration: 'none' }}
                                            >
                                                {item.count} {item.count === 1 ? 'Ad' : 'Ads'}
                                            </Link>
                                            <Link
                                                href={
                                                    item.state
                                                        ? `/ads/state/${slugify(item.state)}/city/${slugify(item.city)}`
                                                        : `/ads/city/${slugify(item.city)}`
                                                }
                                                target="_blank"
                                                style={{ fontSize: '0.76rem', textDecoration: 'none' }}
                                                title="Open live city page"
                                            >
                                                🔗
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* All 36 States & Union Territories */}
                    <div className="admin-panel">
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 850, margin: '0 0 0.35rem 0' }}>
                            🗺️ All 36 Indian States &amp; Union Territories
                        </h2>
                        <p style={{ fontSize: '0.82rem', color: 'var(--muted)', margin: '0 0 1rem 0' }}>
                            Complete pan-India state directory configured for location-based search and SEO landing pages.
                        </p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.75rem' }}>
                            {filteredStates.map(st => {
                                const stCount = stateCountMap[st.name] || 0
                                return (
                                    <div
                                        key={st.name}
                                        style={{
                                            padding: '0.75rem 0.9rem',
                                            borderRadius: 'var(--radius-md)',
                                            background: 'hsl(var(--bg-surface))',
                                            border: '1px solid hsl(var(--border))',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                        }}
                                    >
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontWeight: 750, fontSize: '0.84rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {st.name}
                                            </div>
                                            <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>
                                                {st.districts.length} Districts
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            <Link
                                                href={`/dashboard/moderator?tab=all&q=${encodeURIComponent(st.name)}`}
                                                className="badge"
                                                style={{
                                                    fontSize: '0.7rem',
                                                    fontWeight: 800,
                                                    background: stCount > 0 ? 'hsl(140 70% 45% / 0.14)' : 'hsl(var(--bg-card))',
                                                    color: stCount > 0 ? 'hsl(140 70% 35%)' : 'var(--muted)',
                                                    textDecoration: 'none',
                                                }}
                                            >
                                                {stCount} Ads
                                            </Link>
                                            <Link
                                                href={`/ads/state/${slugify(st.name)}`}
                                                target="_blank"
                                                style={{ fontSize: '0.76rem', textDecoration: 'none' }}
                                                title="Open live state page"
                                            >
                                                🔗
                                            </Link>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
