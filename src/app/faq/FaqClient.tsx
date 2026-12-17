'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'

import { FAQ_DATA, FaqCategory, FaqItem } from '@/lib/faq-data'

function AccordionItem({ item, index }: { item: FaqItem; index: number }) {
    const [open, setOpen] = useState(index === 0)
    const [feedback, setFeedback] = useState<'yes' | 'no' | null>(null)

    return (
        <div style={{
            borderBottom: '1px solid hsl(var(--border))',
            transition: 'background var(--ease-fast)',
            background: open ? 'hsl(var(--bg-surface) / 0.5)' : 'transparent',
        }}>
            <button
                onClick={() => setOpen(!open)}
                style={{
                    width: '100%',
                    padding: '1.25rem 1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: open ? 'hsl(var(--primary))' : 'hsl(var(--text-primary))',
                    fontWeight: open ? 800 : 650,
                    fontSize: '1rem',
                    lineHeight: 1.4,
                    transition: 'color var(--ease-fast)',
                }}
            >
                <span>{item.q}</span>
                <span style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: open ? 'hsl(var(--primary) / 0.15)' : 'hsl(var(--border))',
                    color: open ? 'hsl(var(--primary))' : 'hsl(var(--text-secondary))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.85rem',
                    flexShrink: 0,
                    transition: 'all 0.2s ease',
                    transform: open ? 'rotate(180deg)' : 'rotate(0deg)'
                }}>
                    ▼
                </span>
            </button>

            <div style={{
                maxHeight: open ? '600px' : '0',
                overflow: 'hidden',
                transition: 'max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            }}>
                <div style={{
                    padding: '0 1.5rem 1.5rem 1.5rem',
                    fontSize: '0.92rem',
                    color: 'hsl(var(--text-secondary))',
                    lineHeight: 1.75,
                    whiteSpace: 'pre-line'
                }}>
                    <p style={{ margin: 0 }}>{item.a}</p>

                    {/* Feedback reaction */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        marginTop: '1rem',
                        paddingTop: '0.75rem',
                        borderTop: '1px solid hsl(var(--border) / 0.5)',
                        fontSize: '0.78rem',
                        color: 'hsl(var(--text-muted))'
                    }}>
                        <span>Was this answer helpful?</span>
                        {feedback ? (
                            <span style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>
                                {feedback === 'yes' ? '👍 Thank you for your feedback!' : '👎 We will improve this answer.'}
                            </span>
                        ) : (
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                                <button
                                    onClick={() => setFeedback('yes')}
                                    className="btn btn-sm"
                                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', background: 'hsl(var(--bg-card))', border: '1px solid hsl(var(--border))' }}
                                >
                                    👍 Yes
                                </button>
                                <button
                                    onClick={() => setFeedback('no')}
                                    className="btn btn-sm"
                                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', background: 'hsl(var(--bg-card))', border: '1px solid hsl(var(--border))' }}
                                >
                                    👎 No
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default function FaqClient() {
    const [activeCategory, setActiveCategory] = useState('general')
    const [search, setSearch] = useState('')

    const filteredData = useMemo(() => {
        const q = search.toLowerCase().trim()
        if (!q) return FAQ_DATA

        return FAQ_DATA.map(cat => ({
            ...cat,
            items: cat.items.filter(
                item =>
                    item.q.toLowerCase().includes(q) ||
                    item.a.toLowerCase().includes(q)
            )
        })).filter(cat => cat.items.length > 0)
    }, [search])

    const activeCat = search
        ? filteredData
        : FAQ_DATA.filter(c => c.id === activeCategory)

    const totalQuestions = FAQ_DATA.reduce((sum, c) => sum + c.items.length, 0)

    return (
        <>
            {/* Hero */}
            <div style={{
                background: 'radial-gradient(ellipse at 50% -20%, hsl(var(--primary) / 0.12), transparent 70%), hsl(var(--bg-surface))',
                borderBottom: '1px solid hsl(var(--border))',
                padding: '3.5rem 1rem 3rem',
                textAlign: 'center',
            }}>
                <div className="container" style={{ maxWidth: '800px' }}>
                    <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        background: 'hsl(var(--primary) / 0.12)',
                        color: 'hsl(var(--primary))',
                        padding: '0.35rem 1rem',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.8rem',
                        fontWeight: 750,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        marginBottom: '1rem',
                    }}>
                        💬 Help Center &amp; Knowledge Base
                    </div>
                    <h1 style={{
                        fontSize: 'clamp(2rem, 5vw, 3.2rem)',
                        fontWeight: 900,
                        letterSpacing: '-0.03em',
                        marginBottom: '0.75rem',
                        lineHeight: 1.15,
                    }}>
                        Frequently Asked <span style={{ color: 'hsl(var(--primary))' }}>Questions</span>
                    </h1>
                    <p style={{
                        color: 'hsl(var(--text-secondary))',
                        fontSize: '1rem',
                        marginBottom: '1.75rem',
                    }}>
                        {totalQuestions} comprehensive answers to guide your buying and selling journey on MyAdsIndia
                    </p>

                    {/* Search */}
                    <div style={{ position: 'relative', maxWidth: '520px', margin: '0 auto' }}>
                        <span style={{
                            position: 'absolute',
                            left: '1.1rem',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            fontSize: '1.1rem',
                            pointerEvents: 'none',
                        }}>🔍</span>
                        <input
                            id="faq-search"
                            type="search"
                            placeholder="Search topics: posting ads, payments, safety, account..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '0.85rem 1.25rem 0.85rem 2.85rem',
                                borderRadius: 'var(--radius-full)',
                                border: '2px solid hsl(var(--border))',
                                fontSize: '0.95rem',
                                background: 'hsl(var(--bg-card))',
                                color: 'hsl(var(--text-primary))',
                                outline: 'none',
                                boxShadow: 'var(--shadow-sm)',
                                transition: 'border-color var(--ease-fast)',
                            }}
                            onFocus={e => (e.target.style.borderColor = 'hsl(var(--primary))')}
                            onBlur={e => (e.target.style.borderColor = 'hsl(var(--border))')}
                        />
                    </div>
                </div>
            </div>

            {/* Body */}
            <div className="container" style={{ maxWidth: '950px', padding: '2.5rem 1rem 5rem' }}>

                {/* Search Results Mode */}
                {search ? (
                    <div>
                        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                                Search results for &ldquo;{search}&rdquo;
                            </h3>
                            <button
                                onClick={() => setSearch('')}
                                className="btn btn-secondary btn-sm"
                            >
                                ✕ Clear Search
                            </button>
                        </div>

                        {filteredData.length === 0 ? (
                            <div className="card" style={{ textAlign: 'center', padding: '4rem 1.5rem', color: 'hsl(var(--text-secondary))' }}>
                                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🤔</div>
                                <h3 style={{ marginBottom: '0.5rem', color: 'hsl(var(--text-primary))' }}>No matching questions found</h3>
                                <p style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                                    Try searching with simpler keywords (e.g. &ldquo;price&rdquo;, &ldquo;post&rdquo;, &ldquo;safety&rdquo;) or browse by category.
                                </p>
                                <button
                                    onClick={() => setSearch('')}
                                    className="btn btn-primary btn-sm"
                                >
                                    Browse All Categories
                                </button>
                            </div>
                        ) : (
                            filteredData.map(cat => (
                                <div key={cat.id} style={{ marginBottom: '2rem' }}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem',
                                        marginBottom: '0.75rem',
                                        padding: '0 0.25rem',
                                    }}>
                                        <span>{cat.icon}</span>
                                        <span style={{ fontWeight: 750, fontSize: '0.9rem', color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{cat.label}</span>
                                        <span style={{ background: 'hsl(var(--primary) / 0.12)', color: 'hsl(var(--primary))', padding: '0.1rem 0.55rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 800 }}>{cat.items.length}</span>
                                    </div>
                                    <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: 'var(--radius-xl)' }}>
                                        {cat.items.map((item, i) => (
                                            <AccordionItem key={i} item={item} index={i} />
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                ) : (
                    <div className="faq-layout">

                        {/* Sidebar Tabs */}
                        <nav className="faq-nav-sidebar">
                            {FAQ_DATA.map(cat => (
                                <button
                                    key={cat.id}
                                    id={`faq-tab-${cat.id}`}
                                    onClick={() => setActiveCategory(cat.id)}
                                    className={`faq-cat-btn ${activeCategory === cat.id ? 'active' : ''}`}
                                >
                                    <span style={{ fontSize: '1.15rem' }}>{cat.icon}</span>
                                    <span>{cat.label}</span>
                                    <span className="faq-cat-count">
                                        {cat.items.length}
                                    </span>
                                </button>
                            ))}

                            {/* Still Need Help (Desktop) */}
                            <div className="faq-help-card-desktop">
                                <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>🙋</div>
                                <p style={{ fontSize: '0.88rem', fontWeight: 750, color: 'hsl(var(--text-primary))', margin: '0 0 0.25rem 0' }}>Still have questions?</p>
                                <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', marginBottom: '1rem', lineHeight: 1.5 }}>Our team is available to assist you 7 days a week.</p>
                                <Link href="/contact" className="btn btn-primary btn-sm" style={{ width: '100%', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 750 }}>
                                    💬 Contact Support
                                </Link>
                            </div>
                        </nav>

                        {/* FAQ Accordion Panel */}
                        <div style={{ minWidth: 0 }}>
                            {activeCat.map(cat => (
                                <div key={cat.id}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
                                        <span style={{
                                            width: '44px',
                                            height: '44px',
                                            borderRadius: 'var(--radius-md)',
                                            background: 'hsl(var(--primary) / 0.12)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '1.35rem',
                                        }}>{cat.icon}</span>
                                        <div>
                                            <h2 style={{ fontSize: '1.3rem', fontWeight: 850, letterSpacing: '-0.02em', margin: 0 }}>{cat.label}</h2>
                                            <p style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', margin: '0.2rem 0 0 0' }}>{cat.items.length} answers available</p>
                                        </div>
                                    </div>

                                    <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: '1.5rem', borderRadius: 'var(--radius-xl)' }}>
                                        {cat.items.map((item, i) => (
                                            <AccordionItem key={i} item={item} index={i} />
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Bottom Support & CTA Banner */}
                <div style={{
                    marginTop: '3.5rem',
                    padding: '2.5rem 1.5rem',
                    borderRadius: 'var(--radius-xl)',
                    background: 'radial-gradient(circle at 50% 50%, hsl(var(--primary) / 0.12), transparent 75%), hsl(var(--bg-surface))',
                    border: '1px solid hsl(var(--border))',
                    textAlign: 'center',
                }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🚀</div>
                    <h3 style={{ fontWeight: 900, fontSize: '1.45rem', marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>
                        Ready to Start Buying &amp; Selling?
                    </h3>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', maxWidth: '550px', margin: '0 auto 1.75rem', lineHeight: 1.6 }}>
                        Join thousands of verified Indians trading everyday on MyAdsIndia — 100% free with no commissions.
                    </p>
                    <div style={{ display: 'flex', gap: '0.875rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <Link href="/dashboard/user/post" rel="nofollow" className="btn btn-primary btn-lg">🚀 Post a Free Ad</Link>
                        <Link href="/ads" className="btn btn-secondary btn-lg">🔍 Browse Listings</Link>
                        <Link href="/contact" className="btn btn-outline btn-lg">💬 Get Help</Link>
                    </div>
                </div>
            </div>

            {/* Mobile & Component CSS */}
            <style jsx>{`
                .faq-layout {
                    display: grid;
                    grid-template-columns: 240px 1fr;
                    gap: 2.25rem;
                    align-items: start;
                }

                .faq-nav-sidebar {
                    position: sticky;
                    top: calc(var(--nav-h) + 1rem);
                    display: flex;
                    flex-direction: column;
                    gap: 0.4rem;
                }

                .faq-cat-btn {
                    display: flex;
                    align-items: center;
                    gap: 0.65rem;
                    padding: 0.75rem 1rem;
                    border-radius: var(--radius-md);
                    border: none;
                    cursor: pointer;
                    text-align: left;
                    font-weight: 600;
                    font-size: 0.88rem;
                    background: transparent;
                    color: hsl(var(--text-secondary));
                    transition: all var(--ease-fast);
                    border-left: 3px solid transparent;
                }

                .faq-cat-btn:hover {
                    background: hsl(var(--bg-surface));
                    color: hsl(var(--text-primary));
                }

                .faq-cat-btn.active {
                    background: hsl(var(--primary) / 0.1);
                    color: hsl(var(--primary));
                    font-weight: 800;
                    border-left: 3px solid hsl(var(--primary));
                }

                .faq-cat-count {
                    margin-left: auto;
                    font-size: 0.72rem;
                    font-weight: 800;
                    background: hsl(var(--border));
                    color: hsl(var(--text-muted));
                    padding: 0.1rem 0.45rem;
                    border-radius: 999px;
                    min-width: 22px;
                    text-align: center;
                }

                .faq-cat-btn.active .faq-cat-count {
                    background: hsl(var(--primary) / 0.15);
                    color: hsl(var(--primary));
                }

                .faq-help-card-desktop {
                    margin-top: 1.5rem;
                    padding: 1.35rem;
                    border-radius: var(--radius-lg);
                    background: linear-gradient(135deg, hsl(var(--primary) / 0.08), hsl(var(--secondary) / 0.06));
                    border: 1px solid hsl(var(--border));
                    text-align: center;
                }

                @media (max-width: 768px) {
                    .faq-layout {
                        display: flex;
                        flex-direction: column;
                        gap: 1.25rem;
                    }

                    .faq-nav-sidebar {
                        position: static;
                        flex-direction: row;
                        overflow-x: auto;
                        -webkit-overflow-scrolling: touch;
                        padding-bottom: 0.4rem;
                        gap: 0.45rem;
                        scrollbar-width: none;
                        width: 100%;
                    }

                    .faq-nav-sidebar::-webkit-scrollbar {
                        display: none;
                    }

                    .faq-cat-btn {
                        white-space: nowrap;
                        flex-shrink: 0;
                        padding: 0.45rem 0.85rem;
                        border-radius: 9999px;
                        border: 1px solid hsl(var(--border));
                        font-size: 0.82rem;
                        background: hsl(var(--bg-card));
                    }

                    .faq-cat-btn.active {
                        border-color: hsl(var(--primary));
                        background: hsl(var(--primary));
                        color: white !important;
                    }

                    .faq-cat-btn.active .faq-cat-count {
                        background: white;
                        color: hsl(var(--primary));
                    }

                    .faq-help-card-desktop {
                        display: none;
                    }
                }
            `}</style>
        </>
    )
}
