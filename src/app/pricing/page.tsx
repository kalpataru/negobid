'use client'

import { useState } from 'react'
import Link from 'next/link'
import RazorpayCheckoutButton from '@/components/razorpay-checkout-button'

const HERO_HIGHLIGHTS = [
  {
    title: '₹0 Free Plan',
    detail: '4 live ads · 2 posts / 30d',
    dot: '#22c55e',
  },
  {
    title: '0% Commission',
    detail: 'Direct phone, WhatsApp & chat',
    dot: '#38bdf8',
  },
  {
    title: 'Verified Badges',
    detail: 'Smart, Pro & Business tags',
    dot: '#fb923c',
  },
  {
    title: 'AI Ad Studio',
    detail: 'Auto listing photos & copy',
    dot: '#a78bfa',
  },
]

const PRICING_FAQS = [
  {
    q: 'What is included in the ₹0 Starter Free plan?',
    a: 'Starter Free includes up to 4 live listings at once, 2 ad posts every rolling 30 days, and up to 6 photos per ad (minimum 1 photo required). Live view counts, 90-day validity, and direct buyer inquiries via in-app chat are included at zero commission.',
  },
  {
    q: 'How does the ₹99 Single-Ad Boost work?',
    a: 'The ₹99 add-on promotes a single listing to the Featured Spotlight at the top of city and category feeds for 7 days. It also unlocks AI Photo-to-Description and AI Photo Generator tools for that listing without a monthly subscription.',
  },
  {
    q: 'What do Seller Badges add to my listings?',
    a: 'Paid plans display a Smart Seller, Pro Seller, or Business Hub badge directly on your ad cards and seller profile. Badges help local buyers identify established, active accounts in search results.',
  },
  {
    q: 'Are AI listing tools included in monthly and annual plans?',
    a: 'Yes. Smart Seller (₹149/mo), Pro Seller (₹299/mo), and Business Hub (₹499/mo) include full access to AI Photo-to-Description and AI Description-to-Photo tools, along with 1 to 15 monthly Featured Boost credits.',
  },
  {
    q: 'How is the 20% annual billing discount calculated?',
    a: 'Annual billing reduces the monthly rate by 20% across paid tiers: Smart Seller is ₹119/mo (₹1,428 billed yearly, saving ₹360), Pro Seller is ₹239/mo (₹2,868 billed yearly, saving ₹720), and Business Hub is ₹399/mo (₹4,788 billed yearly, saving ₹1,200).',
  },
  {
    q: 'Which payment methods are accepted and when do plans activate?',
    a: 'Checkout supports all major UPI apps, RuPay, Visa, and Mastercard debit or credit cards, and Indian NetBanking. Plan limits, badges, and boost credits activate automatically right after payment verification.',
  },
]

const COMPARISON_ROWS = [
  {
    feature: 'Seller Profile Badge',
    free: 'Standard Member',
    smart: '⚡ Smart Seller',
    pro: '💎 Pro Seller',
    biz: '🏢 Business Hub',
  },
  {
    feature: 'Concurrent Live Listings',
    free: '4 Live Ads',
    smart: '25 Active Ads',
    pro: '75 Active Ads',
    biz: 'Unlimited',
  },
  {
    feature: '30-Day Posting Quota',
    free: '2 Posts / 30 days',
    smart: '15 Posts / 30 days',
    pro: '40 Posts / 30 days',
    biz: 'Unlimited',
  },
  {
    feature: 'Photos per Listing',
    free: 'Up to 6 Photos',
    smart: 'Up to 8 HD Photos',
    pro: 'Up to 9 HD Photos',
    biz: 'Up to 10 HD Photos',
  },
  {
    feature: 'AI Photo & Copy Studio',
    free: '₹99 per post',
    smart: 'Included',
    pro: 'Included',
    biz: 'Included',
  },
  {
    feature: 'Monthly Featured Boosts',
    free: '₹99 per post',
    smart: '1 Boost / month',
    pro: '5 Boosts / month',
    biz: '15 Boosts / month',
  },
  {
    feature: 'Buyer Views & Save Metrics',
    free: 'Included',
    smart: 'Included',
    pro: 'Views & Saves',
    biz: 'Full Store Analytics',
  },
  {
    feature: 'Feed Placement Priority',
    free: 'Standard Feed',
    smart: 'Boost-Ready',
    pro: 'Priority Category Feed',
    biz: 'Top Pan-India Dealer Feed',
  },
  {
    feature: 'Listing Validity',
    free: '90 Days + Free Renew',
    smart: '90 Days + Quick Renew',
    pro: '90 Days + Priority Renew',
    biz: 'Extended Commercial Term',
  },
  {
    feature: 'Sales Commission',
    free: '0%',
    smart: '0%',
    pro: '0%',
    biz: '0%',
  },
]

function CheckIcon({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: '17px',
        height: '17px',
        borderRadius: '50%',
        background: `${color}18`,
        border: `1px solid ${color}42`,
        color,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '0.66rem',
        fontWeight: 900,
        flexShrink: 0,
        marginTop: '2px',
      }}
    >
      ✓
    </span>
  )
}

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly')
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(0)

  // 20% discount on annual plans
  const smartMonthly = billingCycle === 'yearly' ? 119 : 149
  const proMonthly = billingCycle === 'yearly' ? 239 : 299
  const bizMonthly = billingCycle === 'yearly' ? 399 : 499

  const smartTotalPaise = (billingCycle === 'yearly' ? smartMonthly * 12 : smartMonthly) * 100
  const proTotalPaise = (billingCycle === 'yearly' ? proMonthly * 12 : proMonthly) * 100
  const bizTotalPaise = (billingCycle === 'yearly' ? bizMonthly * 12 : bizMonthly) * 100

  return (
    <div style={{ minHeight: '100vh', background: 'hsl(var(--bg))', color: 'hsl(var(--text-primary))' }}>
      <style>{`
        .mai-pricing-hero {
          position: relative;
          overflow: hidden;
          padding: 2.3rem 0 4.35rem;
          background: linear-gradient(155deg, #060a13 0%, #0f172a 52%, #1a1426 100%);
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          text-align: center;
        }
        .mai-pricing-hero-bg {
          position: absolute;
          inset: 0;
          pointer-events: none;
          background:
            radial-gradient(ellipse 58% 68% at 16% 26%, rgba(249, 115, 22, 0.20) 0%, transparent 60%),
            radial-gradient(ellipse 52% 62% at 84% 22%, rgba(99, 102, 241, 0.20) 0%, transparent 58%),
            radial-gradient(ellipse 48% 48% at 50% 100%, rgba(16, 185, 129, 0.12) 0%, transparent 55%);
        }
        .mai-pricing-hero-bg::after {
          content: "";
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px);
          background-size: 24px 24px;
          mask-image: radial-gradient(ellipse 75% 75% at 50% 45%, #000 35%, transparent 90%);
          -webkit-mask-image: radial-gradient(ellipse 75% 75% at 50% 45%, #000 35%, transparent 90%);
        }
        .mai-hero-highlights {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 0.6rem;
          max-width: 880px;
          margin: 0 auto 1.25rem;
          text-align: left;
        }
        .mai-hero-chip {
          padding: 0.58rem 0.78rem;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.055);
          border: 1px solid rgba(255, 255, 255, 0.12);
          backdrop-filter: blur(10px);
          display: flex;
          flex-direction: column;
          gap: 0.12rem;
        }
        .mai-pricing-deck-wrap {
          margin-top: -2.8rem;
          position: relative;
          z-index: 5;
        }
        .mai-pricing-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 0.95rem;
          align-items: stretch;
          margin-bottom: 1.6rem;
        }
        .mai-plan-card {
          position: relative;
          display: flex;
          flex-direction: column;
          border-radius: 20px;
          padding: 1.35rem 1.2rem 1.25rem;
          background: hsl(var(--bg-card));
          border: 1.5px solid hsl(var(--border));
          box-shadow: 0 4px 16px -6px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04);
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s ease, border-color 0.2s ease;
          overflow: visible;
        }
        .mai-plan-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 38px -14px rgba(15, 23, 42, 0.14);
        }
        .mai-plan-card-featured {
          border: 2px solid hsl(var(--primary));
          background:
            radial-gradient(ellipse 90% 45% at 50% 0%, hsl(var(--primary) / 0.11), transparent 70%),
            hsl(var(--bg-card));
          box-shadow: 0 20px 44px -14px hsl(var(--primary) / 0.25), 0 0 0 1px hsl(var(--primary) / 0.14);
          transform: translateY(-4px);
        }
        .mai-plan-card-featured:hover {
          transform: translateY(-7px);
          box-shadow: 0 24px 50px -12px hsl(var(--primary) / 0.32);
        }
        .mai-quota-strip {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0.35rem;
          margin-bottom: 1rem;
        }
        .mai-quota-pill {
          padding: 0.4rem 0.3rem;
          border-radius: 10px;
          background: hsl(var(--bg-surface) / 0.85);
          border: 1px solid hsl(var(--border) / 0.85);
          text-align: center;
          display: flex;
          flex-direction: column;
          gap: 0.06rem;
        }
        .mai-addons-grid {
          display: grid;
          grid-template-columns: 1.25fr 1fr;
          gap: 0.95rem;
          margin-bottom: 2.25rem;
        }
        .mai-addon-points {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.42rem 0.75rem;
          margin: 0.75rem 0 0;
          padding: 0;
          list-style: none;
          font-size: 0.79rem;
          color: hsl(var(--text-primary));
        }
        .mai-trust-strip-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0.85rem;
          margin-bottom: 2.25rem;
        }
        .mai-faq-shell {
          position: relative;
          overflow: hidden;
          border-radius: 20px;
          padding: 1.5rem 1.65rem;
          background:
            radial-gradient(ellipse 45% 55% at 0% 0%, hsl(var(--primary) / 0.06) 0%, transparent 70%),
            radial-gradient(ellipse 45% 55% at 100% 100%, hsl(217 91% 60% / 0.05) 0%, transparent 70%),
            hsl(var(--bg-card));
          border: 1px solid hsl(var(--border));
          box-shadow: 0 4px 18px -8px rgba(15, 23, 42, 0.06);
          display: grid;
          grid-template-columns: 290px minmax(0, 1fr);
          gap: 1.5rem;
          align-items: start;
        }
        .mai-faq-shell::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, hsl(var(--primary)) 0%, #4f46e5 52%, #16a34a 100%);
        }
        .mai-compare-row:hover {
          background: hsl(var(--bg-surface) / 0.55);
        }
        @media (max-width: 1180px) {
          .mai-pricing-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 1rem;
          }
          .mai-plan-card-featured {
            transform: none;
          }
        }
        @media (max-width: 960px) {
          .mai-hero-highlights {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .mai-addons-grid,
          .mai-trust-strip-grid,
          .mai-faq-shell {
            grid-template-columns: 1fr;
          }
          .mai-faq-shell {
            padding: 1.15rem 1rem;
            gap: 1rem;
          }
        }
        @media (max-width: 640px) {
          .mai-pricing-hero {
            padding: 1.6rem 0 3.5rem;
          }
          .mai-hero-highlights {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0.45rem;
          }
          .mai-hero-chip {
            padding: 0.48rem 0.62rem;
          }
          .mai-pricing-grid,
          .mai-addon-points {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* ── 1. Executive Pricing Header ── */}
      <section className="mai-pricing-hero">
        <div className="mai-pricing-hero-bg" aria-hidden="true" />
        <div className="container" style={{ maxWidth: '1040px', position: 'relative', zIndex: 2 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.28rem 0.85rem',
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              borderRadius: '9999px',
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: 'rgba(248, 250, 252, 0.94)',
              marginBottom: '0.7rem',
              backdropFilter: 'blur(12px)',
            }}
          >
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                background: '#22c55e',
                boxShadow: '0 0 0 3px rgba(34, 197, 94, 0.25)',
              }}
            />
            <span>Plans &amp; Pricing · India Marketplace</span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.85rem, 4vw, 2.85rem)',
              fontWeight: 900,
              letterSpacing: '-0.035em',
              lineHeight: 1.12,
              color: '#ffffff',
              margin: '0 0 0.5rem',
            }}
          >
            Plans Built for <span className="text-gradient">Every Seller</span>
          </h1>

          <p
            style={{
              fontSize: 'clamp(0.88rem, 1.45vw, 1rem)',
              color: 'rgba(226, 232, 240, 0.82)',
              maxWidth: '560px',
              margin: '0 auto 1.15rem',
              lineHeight: 1.48,
              fontWeight: 500,
            }}
          >
            List personal items for free, or switch to a seller plan as your inventory grows.
          </p>

          {/* Structured 4-Item Key Spec Bar (Replaces Prose Paragraph) */}
          <div className="mai-hero-highlights" aria-label="Core marketplace highlights">
            {HERO_HIGHLIGHTS.map((item) => (
              <div key={item.title} className="mai-hero-chip">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.42rem' }}>
                  <span
                    aria-hidden="true"
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      background: item.dot,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: '0.8rem', fontWeight: 850, color: '#ffffff', letterSpacing: '-0.01em' }}>
                    {item.title}
                  </span>
                </div>
                <span style={{ fontSize: '0.72rem', color: 'rgba(203, 213, 225, 0.82)', fontWeight: 600, paddingLeft: '0.86rem' }}>
                  {item.detail}
                </span>
              </div>
            ))}
          </div>

          {/* Monthly / Annual Billing Cycle Switcher */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.55rem' }}>
            <div
              role="group"
              aria-label="Billing cycle selector"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                background: 'rgba(15, 23, 42, 0.78)',
                padding: '0.26rem',
                borderRadius: '999px',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                backdropFilter: 'blur(12px)',
                boxShadow: '0 12px 30px rgba(0, 0, 0, 0.28)',
                gap: '0.25rem',
              }}
            >
              <button
                type="button"
                aria-pressed={billingCycle === 'monthly'}
                onClick={() => setBillingCycle('monthly')}
                style={{
                  padding: '0.44rem 1.2rem',
                  borderRadius: '999px',
                  border: 'none',
                  background:
                    billingCycle === 'monthly'
                      ? 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)'
                      : 'transparent',
                  color: billingCycle === 'monthly' ? '#ffffff' : 'rgba(226, 232, 240, 0.85)',
                  fontWeight: 800,
                  fontSize: '0.81rem',
                  cursor: 'pointer',
                  boxShadow: billingCycle === 'monthly' ? '0 4px 14px rgba(249, 115, 22, 0.35)' : 'none',
                  transition: 'all 0.18s ease',
                }}
              >
                Monthly
              </button>
              <button
                type="button"
                aria-pressed={billingCycle === 'yearly'}
                onClick={() => setBillingCycle('yearly')}
                style={{
                  padding: '0.44rem 1.2rem',
                  borderRadius: '999px',
                  border: 'none',
                  background:
                    billingCycle === 'yearly'
                      ? 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)'
                      : 'transparent',
                  color: billingCycle === 'yearly' ? '#ffffff' : 'rgba(226, 232, 240, 0.85)',
                  fontWeight: 800,
                  fontSize: '0.81rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.42rem',
                  boxShadow: billingCycle === 'yearly' ? '0 4px 14px rgba(249, 115, 22, 0.35)' : 'none',
                  transition: 'all 0.18s ease',
                }}
              >
                <span>Annual</span>
                <span
                  style={{
                    fontSize: '0.64rem',
                    fontWeight: 900,
                    background: '#22c55e',
                    color: '#052e16',
                    padding: '0.1rem 0.44rem',
                    borderRadius: '999px',
                    letterSpacing: '0.02em',
                  }}
                >
                  20% OFF
                </span>
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.35rem 0.75rem',
                fontSize: '0.73rem',
                fontWeight: 600,
                color: 'rgba(203, 213, 225, 0.78)',
              }}
            >
              <span>UPI</span>
              <span aria-hidden="true">·</span>
              <span>RuPay, Visa &amp; Mastercard</span>
              <span aria-hidden="true">·</span>
              <span>NetBanking</span>
              <span aria-hidden="true">·</span>
              <span>Instant Activation</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Main Content Container ── */}
      <div className="container mai-pricing-deck-wrap" style={{ maxWidth: '1420px', paddingBottom: '3.25rem' }}>
        {/* ── 2. 4-Tier Seller Plans Deck ── */}
        <div className="mai-pricing-grid">
          {/* PLAN 1: Starter Free (₹0) */}
          <div
            className="mai-plan-card"
            style={{
              borderColor: 'rgba(22, 163, 74, 0.34)',
              background:
                'radial-gradient(ellipse 85% 40% at 50% 0%, rgba(22, 163, 74, 0.06), transparent 70%), hsl(var(--bg-card))',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '-11px',
                left: '1.1rem',
                background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
                color: '#ffffff',
                fontSize: '0.63rem',
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                padding: '0.2rem 0.68rem',
                borderRadius: '999px',
                boxShadow: '0 4px 10px rgba(22, 163, 74, 0.25)',
              }}
            >
              Free Plan
            </div>

            <div style={{ marginBottom: '0.75rem', marginTop: '0.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem' }}>
                <span style={{ fontSize: '0.67rem', fontWeight: 850, textTransform: 'uppercase', color: '#15803d', letterSpacing: '0.05em' }}>
                  Personal Sellers
                </span>
                <span
                  style={{
                    fontSize: '0.62rem',
                    fontWeight: 800,
                    padding: '0.1rem 0.48rem',
                    borderRadius: '999px',
                    background: 'rgba(22, 163, 74, 0.11)',
                    color: '#15803d',
                  }}
                >
                  No Card Needed
                </span>
              </div>
              <h2 style={{ fontSize: '1.26rem', fontWeight: 900, margin: '0.2rem 0 0.18rem', letterSpacing: '-0.02em' }}>
                Starter Free
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.42 }}>
                For household items, vehicles, and occasional local listings.
              </p>
            </div>

            {/* Price Box */}
            <div
              style={{
                padding: '0.75rem 0.9rem',
                borderRadius: '13px',
                background: 'hsl(var(--bg-surface) / 0.78)',
                border: '1px solid hsl(var(--border))',
                marginBottom: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.28rem' }}>
                <span style={{ fontSize: '2.05rem', fontWeight: 950, letterSpacing: '-0.03em', lineHeight: 1 }}>₹0</span>
                <span style={{ fontSize: '0.77rem', color: 'var(--muted)', fontWeight: 700 }}>always free</span>
              </div>
              <div style={{ fontSize: '0.71rem', color: '#15803d', fontWeight: 800, marginTop: '0.25rem' }}>
                0% commission · Direct buyer inquiries
              </div>
            </div>

            {/* Quick Quota Snapshot Pills */}
            <div className="mai-quota-strip">
              <div className="mai-quota-pill">
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: '#15803d' }}>4</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Live Ads</span>
              </div>
              <div className="mai-quota-pill">
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>6</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Posts / 30d</span>
              </div>
              <div className="mai-quota-pill">
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>6</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Photos / Ad</span>
              </div>
            </div>

            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '0 0 1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.48rem',
                fontSize: '0.8rem',
              }}
            >
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#16a34a" />
                <span><strong>4 live listings</strong> at a time</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#16a34a" />
                <span><strong>2 posts</strong> per 30-day cycle</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#16a34a" />
                <span><strong>1 to 6 photos</strong> per ad</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#16a34a" />
                <span><strong>Live view &amp; save</strong> counters</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#16a34a" />
                <span><strong>90-day validity</strong> + free renewal</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#16a34a" />
                <span><strong>In-app buyer chat</strong> (₹99 to show phone/links)</span>
              </li>
            </ul>

            <Link
              href="/dashboard/user/post"
              rel="nofollow"
              className="btn"
              style={{
                marginTop: 'auto',
                width: '100%',
                justifyContent: 'center',
                padding: '0.72rem 1rem',
                fontWeight: 850,
                fontSize: '0.83rem',
                borderRadius: '11px',
                background: 'rgba(22, 163, 74, 0.12)',
                color: '#15803d',
                border: '1.5px solid rgba(22, 163, 74, 0.36)',
              }}
            >
              Start Posting Free &rarr;
            </Link>
          </div>

          {/* PLAN 2: Smart Seller (₹149/mo) */}
          <div
            className="mai-plan-card"
            style={{
              borderColor: 'rgba(2, 132, 199, 0.34)',
              background:
                'radial-gradient(ellipse 85% 40% at 50% 0%, rgba(2, 132, 199, 0.06), transparent 70%), hsl(var(--bg-card))',
            }}
          >
            <div style={{ marginBottom: '0.75rem', marginTop: '0.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.67rem', fontWeight: 850, textTransform: 'uppercase', color: '#0284c7', letterSpacing: '0.05em' }}>
                  Regular Sellers
                </span>
                <span
                  style={{
                    fontSize: '0.62rem',
                    fontWeight: 850,
                    padding: '0.12rem 0.5rem',
                    borderRadius: '999px',
                    background: 'rgba(2, 132, 199, 0.12)',
                    border: '1px solid rgba(2, 132, 199, 0.32)',
                    color: '#0369a1',
                  }}
                >
                  ⚡ Smart Badge
                </span>
              </div>
              <h2 style={{ fontSize: '1.26rem', fontWeight: 900, margin: '0.2rem 0 0.18rem', letterSpacing: '-0.02em' }}>
                Smart Seller
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.42 }}>
                For active individuals listing multiple items each month.
              </p>
            </div>

            <div
              style={{
                padding: '0.75rem 0.9rem',
                borderRadius: '13px',
                background: 'hsl(var(--bg-surface) / 0.78)',
                border: '1px solid hsl(var(--border))',
                marginBottom: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.3rem', flexWrap: 'wrap' }}>
                {billingCycle === 'yearly' && (
                  <span style={{ fontSize: '0.86rem', color: 'var(--muted)', textDecoration: 'line-through', fontWeight: 700 }}>
                    ₹149
                  </span>
                )}
                <span style={{ fontSize: '2.05rem', fontWeight: 950, letterSpacing: '-0.03em', lineHeight: 1 }}>
                  ₹{smartMonthly}
                </span>
                <span style={{ fontSize: '0.77rem', color: 'var(--muted)', fontWeight: 700 }}>/ month</span>
              </div>
              <div style={{ fontSize: '0.71rem', color: 'hsl(var(--text-secondary))', fontWeight: 750, marginTop: '0.25rem' }}>
                {billingCycle === 'yearly' ? (
                  <span style={{ color: '#15803d', fontWeight: 800 }}>
                    ₹{(smartMonthly * 12).toLocaleString('en-IN')} billed yearly · Save ₹360
                  </span>
                ) : (
                  <span>Includes 1 monthly boost &amp; AI Studio</span>
                )}
              </div>
            </div>

            <div className="mai-quota-strip">
              <div className="mai-quota-pill">
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: '#0284c7' }}>25</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Live Ads</span>
              </div>
              <div className="mai-quota-pill">
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>15</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Posts / 30d</span>
              </div>
              <div className="mai-quota-pill">
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>8 HD</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Photos / Ad</span>
              </div>
            </div>

            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '0 0 1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.48rem',
                fontSize: '0.8rem',
              }}
            >
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#0284c7" />
                <span><strong>⚡ Smart Seller badge</strong> on ads</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#0284c7" />
                <span><strong>AI Photo &amp; Description Studio</strong></span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#0284c7" />
                <span><strong>25 live ads</strong> · <strong>15 posts / 30d</strong></span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#0284c7" />
                <span><strong>1 Featured Boost</strong> per month</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#0284c7" />
                <span><strong>Up to 8 HD photos</strong> per ad</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#0284c7" />
                <span><strong>Live analytics</strong> &amp; priority support</span>
              </li>
            </ul>

            <div style={{ marginTop: 'auto', width: '100%' }}>
              <RazorpayCheckoutButton
                amountInPaise={smartTotalPaise}
                planName={`Smart Seller Plan (${billingCycle === 'yearly' ? 'Annual' : 'Monthly'})`}
                description={`MyAdsIndia Smart Seller ${billingCycle === 'yearly' ? 'Annual' : 'Monthly'} Plan`}
                planType="SMART_SELLER"
                label={
                  billingCycle === 'yearly'
                    ? `Select Annual · ₹${(smartMonthly * 12).toLocaleString('en-IN')}/yr`
                    : 'Select Smart · ₹149/mo'
                }
                className="btn btn-secondary"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  padding: '0.72rem 1rem',
                  fontWeight: 850,
                  fontSize: '0.83rem',
                  borderRadius: '11px',
                  borderColor: 'rgba(2, 132, 199, 0.4)',
                  color: '#0369a1',
                }}
              />
            </div>
          </div>

          {/* PLAN 3: Pro Seller (₹299/mo — RECOMMENDED) */}
          <div className="mai-plan-card mai-plan-card-featured">
            <div
              style={{
                position: 'absolute',
                top: '-12px',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'linear-gradient(135deg, #f97316 0%, #db2777 100%)',
                color: '#ffffff',
                fontSize: '0.64rem',
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                padding: '0.22rem 0.85rem',
                borderRadius: '999px',
                whiteSpace: 'nowrap',
                boxShadow: '0 6px 16px rgba(249, 115, 22, 0.35)',
              }}
            >
              Most Popular
            </div>

            <div style={{ marginBottom: '0.75rem', marginTop: '0.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.67rem', fontWeight: 850, textTransform: 'uppercase', color: 'hsl(var(--primary))', letterSpacing: '0.05em' }}>
                  Power Sellers &amp; Agents
                </span>
                <span
                  style={{
                    fontSize: '0.62rem',
                    fontWeight: 850,
                    padding: '0.12rem 0.5rem',
                    borderRadius: '999px',
                    background: 'rgba(249, 115, 22, 0.14)',
                    border: '1px solid rgba(249, 115, 22, 0.42)',
                    color: '#c2410c',
                  }}
                >
                  💎 Pro Badge
                </span>
              </div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 900, margin: '0.2rem 0 0.18rem', letterSpacing: '-0.02em' }}>
                Pro Seller
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.42 }}>
                For brokers, resellers, and high-volume local traders.
              </p>
            </div>

            <div
              style={{
                padding: '0.75rem 0.9rem',
                borderRadius: '13px',
                background: 'linear-gradient(135deg, hsl(var(--primary) / 0.11) 0%, hsl(var(--accent) / 0.06) 100%)',
                border: '1px solid hsl(var(--primary) / 0.28)',
                marginBottom: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.3rem', flexWrap: 'wrap' }}>
                {billingCycle === 'yearly' && (
                  <span style={{ fontSize: '0.86rem', color: 'var(--muted)', textDecoration: 'line-through', fontWeight: 700 }}>
                    ₹299
                  </span>
                )}
                <span style={{ fontSize: '2.1rem', fontWeight: 950, color: 'hsl(var(--primary-dark))', letterSpacing: '-0.03em', lineHeight: 1 }}>
                  ₹{proMonthly}
                </span>
                <span style={{ fontSize: '0.77rem', color: 'var(--muted)', fontWeight: 700 }}>/ month</span>
              </div>
              <div style={{ fontSize: '0.71rem', color: 'hsl(var(--text-primary))', fontWeight: 800, marginTop: '0.25rem' }}>
                {billingCycle === 'yearly' ? (
                  <span style={{ color: '#15803d' }}>
                    ₹{(proMonthly * 12).toLocaleString('en-IN')} billed yearly · Save ₹720
                  </span>
                ) : (
                  <span>Includes 5 monthly boosts (₹495 value)</span>
                )}
              </div>
            </div>

            <div className="mai-quota-strip">
              <div className="mai-quota-pill" style={{ borderColor: 'hsl(var(--primary) / 0.28)' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: 'hsl(var(--primary))' }}>75</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Live Ads</span>
              </div>
              <div className="mai-quota-pill" style={{ borderColor: 'hsl(var(--primary) / 0.28)' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>40</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Posts / 30d</span>
              </div>
              <div className="mai-quota-pill" style={{ borderColor: 'hsl(var(--primary) / 0.28)' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>9 HD</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Photos / Ad</span>
              </div>
            </div>

            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '0 0 1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.48rem',
                fontSize: '0.8rem',
              }}
            >
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#ea580c" />
                <span><strong>💎 Pro Seller badge</strong> across feeds</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#ea580c" />
                <span><strong>AI Photo &amp; Description Studio</strong></span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#ea580c" />
                <span><strong>75 live ads</strong> · <strong>40 posts / 30d</strong></span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#ea580c" />
                <span><strong>5 Featured Boosts</strong> per month</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#ea580c" />
                <span><strong>Up to 9 HD photos</strong> per ad</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#ea580c" />
                <span><strong>Priority category &amp; city</strong> placement</span>
              </li>
            </ul>

            <div style={{ marginTop: 'auto', width: '100%' }}>
              <RazorpayCheckoutButton
                amountInPaise={proTotalPaise}
                planName={`Pro Seller Plan (${billingCycle === 'yearly' ? 'Annual' : 'Monthly'})`}
                description={`MyAdsIndia Pro Seller ${billingCycle === 'yearly' ? 'Annual' : 'Monthly'} Plan`}
                planType="PRO_SELLER"
                label={
                  billingCycle === 'yearly'
                    ? `Select Annual Pro · ₹${(proMonthly * 12).toLocaleString('en-IN')}/yr`
                    : 'Select Pro · ₹299/mo'
                }
                className="btn btn-primary"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  padding: '0.76rem 1rem',
                  fontWeight: 850,
                  fontSize: '0.84rem',
                  borderRadius: '11px',
                  boxShadow: '0 10px 22px -6px hsl(var(--primary) / 0.4)',
                }}
              />
            </div>
          </div>

          {/* PLAN 4: Business Hub (₹499/mo) */}
          <div
            className="mai-plan-card"
            style={{
              borderColor: 'rgba(124, 58, 237, 0.36)',
              background:
                'radial-gradient(ellipse 85% 40% at 50% 0%, rgba(124, 58, 237, 0.07), transparent 70%), hsl(var(--bg-card))',
            }}
          >
            <div style={{ marginBottom: '0.75rem', marginTop: '0.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.67rem', fontWeight: 850, textTransform: 'uppercase', color: '#7c3aed', letterSpacing: '0.05em' }}>
                  Dealers &amp; Recruiters
                </span>
                <span
                  style={{
                    fontSize: '0.62rem',
                    fontWeight: 850,
                    padding: '0.12rem 0.5rem',
                    borderRadius: '999px',
                    background: 'rgba(124, 58, 237, 0.13)',
                    border: '1px solid rgba(124, 58, 237, 0.38)',
                    color: '#6d28d9',
                  }}
                >
                  🏢 Business Badge
                </span>
              </div>
              <h2 style={{ fontSize: '1.26rem', fontWeight: 900, margin: '0.2rem 0 0.18rem', letterSpacing: '-0.02em' }}>
                Business Hub
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.42 }}>
                For showrooms, real estate agencies, and hiring teams.
              </p>
            </div>

            <div
              style={{
                padding: '0.75rem 0.9rem',
                borderRadius: '13px',
                background: 'hsl(var(--bg-surface) / 0.78)',
                border: '1px solid hsl(var(--border))',
                marginBottom: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.3rem', flexWrap: 'wrap' }}>
                {billingCycle === 'yearly' && (
                  <span style={{ fontSize: '0.86rem', color: 'var(--muted)', textDecoration: 'line-through', fontWeight: 700 }}>
                    ₹499
                  </span>
                )}
                <span style={{ fontSize: '2.05rem', fontWeight: 950, letterSpacing: '-0.03em', lineHeight: 1 }}>
                  ₹{bizMonthly}
                </span>
                <span style={{ fontSize: '0.77rem', color: 'var(--muted)', fontWeight: 700 }}>/ month</span>
              </div>
              <div style={{ fontSize: '0.71rem', color: 'hsl(var(--text-secondary))', fontWeight: 750, marginTop: '0.25rem' }}>
                {billingCycle === 'yearly' ? (
                  <span style={{ color: '#15803d', fontWeight: 800 }}>
                    ₹{(bizMonthly * 12).toLocaleString('en-IN')} billed yearly · Save ₹1,200
                  </span>
                ) : (
                  <span>Unlimited inventory · 15 boosts / mo</span>
                )}
              </div>
            </div>

            <div className="mai-quota-strip">
              <div className="mai-quota-pill">
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: '#7c3aed' }}>∞</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Live Ads</span>
              </div>
              <div className="mai-quota-pill">
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: '#7c3aed' }}>∞</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Posts / 30d</span>
              </div>
              <div className="mai-quota-pill">
                <span style={{ fontSize: '0.88rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>10 HD</span>
                <span style={{ fontSize: '0.62rem', fontWeight: 750, color: 'var(--muted)' }}>Photos / Ad</span>
              </div>
            </div>

            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '0 0 1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.48rem',
                fontSize: '0.8rem',
              }}
            >
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#7c3aed" />
                <span><strong>🏢 Business Hub badge</strong> &amp; storefront</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#7c3aed" />
                <span><strong>Unlimited AI Ad Studio</strong> access</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#7c3aed" />
                <span><strong>Unlimited</strong> live &amp; monthly posts</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#7c3aed" />
                <span><strong>15 Featured Boosts</strong> per month</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#7c3aed" />
                <span><strong>Up to 10 HD photos</strong> per ad</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.48rem' }}>
                <CheckIcon color="#7c3aed" />
                <span><strong>Pan-India dealer feed</strong> &amp; analytics</span>
              </li>
            </ul>

            <div style={{ marginTop: 'auto', width: '100%' }}>
              <RazorpayCheckoutButton
                amountInPaise={bizTotalPaise}
                planName={`Business Hub Plan (${billingCycle === 'yearly' ? 'Annual' : 'Monthly'})`}
                description={`MyAdsIndia Business Hub ${billingCycle === 'yearly' ? 'Annual' : 'Monthly'} Plan`}
                planType="BUSINESS_HUB"
                label={
                  billingCycle === 'yearly'
                    ? `Select Annual Hub · ₹${(bizMonthly * 12).toLocaleString('en-IN')}/yr`
                    : 'Select Business · ₹499/mo'
                }
                className="btn btn-secondary"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  padding: '0.72rem 1rem',
                  fontWeight: 850,
                  fontSize: '0.83rem',
                  borderRadius: '11px',
                  borderColor: 'rgba(124, 58, 237, 0.4)',
                  color: '#6d28d9',
                }}
              />
            </div>
          </div>
        </div>

        {/* ── 3. Single-Post Add-On & Standard Account Tools ── */}
        <section id="powerups" aria-label="Single-Ad Spotlight and Standard Account Tools">
          <div className="mai-addons-grid">
            {/* Left Card: ₹99 Single-Ad Spotlight */}
            <div
              className="card"
              style={{
                padding: '1.35rem 1.45rem',
                borderRadius: '18px',
                border: '1.5px solid hsl(var(--primary) / 0.34)',
                background:
                  'linear-gradient(135deg, rgba(249, 115, 22, 0.08) 0%, rgba(124, 58, 237, 0.05) 55%, hsl(var(--bg-card)) 100%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.95rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                  <span
                    style={{
                      fontSize: '0.66rem',
                      fontWeight: 900,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      padding: '0.18rem 0.65rem',
                      borderRadius: '999px',
                      background: 'linear-gradient(135deg, #ff6b00 0%, #7c3aed 100%)',
                      color: '#ffffff',
                    }}
                  >
                    One-Time Add-On · No Subscription
                  </span>
                  <span
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 900,
                      padding: '0.18rem 0.65rem',
                      borderRadius: '999px',
                      background: 'hsl(var(--primary) / 0.14)',
                      color: 'hsl(var(--primary-dark))',
                      border: '1px solid hsl(var(--primary) / 0.3)',
                    }}
                  >
                    ₹99 / post
                  </span>
                </div>

                <h3 style={{ fontSize: '1.15rem', fontWeight: 900, margin: '0 0 0.22rem', letterSpacing: '-0.02em' }}>
                  Single-Ad Spotlight &amp; AI Studio
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.45 }}>
                  Promote one urgent listing without switching to a monthly plan.
                </p>

                <ul className="mai-addon-points">
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.42rem' }}>
                    <CheckIcon color="#ea580c" />
                    <span>7-day top category &amp; city slot</span>
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.42rem' }}>
                    <CheckIcon color="#ea580c" />
                    <span>AI photo-to-description writer</span>
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.42rem' }}>
                    <CheckIcon color="#ea580c" />
                    <span>AI listing photo generator</span>
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.42rem' }}>
                    <CheckIcon color="#ea580c" />
                    <span>Featured card highlight badge</span>
                  </li>
                </ul>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                <Link
                  href="/dashboard/user/post"
                  rel="nofollow"
                  className="btn btn-primary btn-sm"
                  style={{ fontWeight: 850, borderRadius: '10px', padding: '0.56rem 1.05rem', fontSize: '0.8rem' }}
                >
                  Post &amp; Boost Ad (₹99) &rarr;
                </Link>
                <Link
                  href="/dashboard/user/ads?status=ACTIVE"
                  rel="nofollow"
                  className="btn btn-secondary btn-sm"
                  style={{ fontWeight: 800, borderRadius: '10px', padding: '0.56rem 0.95rem', fontSize: '0.8rem' }}
                >
                  Boost Existing Ad
                </Link>
              </div>
            </div>

            {/* Right Card: Standard Account Tools */}
            <div
              className="card"
              style={{
                padding: '1.35rem 1.45rem',
                borderRadius: '18px',
                border: '1.5px solid rgba(22, 163, 74, 0.32)',
                background:
                  'linear-gradient(135deg, rgba(22, 163, 74, 0.07) 0%, hsl(var(--bg-card)) 75%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.95rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                  <span
                    style={{
                      fontSize: '0.66rem',
                      fontWeight: 900,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      padding: '0.18rem 0.65rem',
                      borderRadius: '999px',
                      background: 'rgba(22, 163, 74, 0.14)',
                      color: '#15803d',
                    }}
                  >
                    Included on All Accounts
                  </span>
                  <span
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 900,
                      padding: '0.18rem 0.65rem',
                      borderRadius: '999px',
                      background: 'rgba(22, 163, 74, 0.12)',
                      color: '#15803d',
                      border: '1px solid rgba(22, 163, 74, 0.28)',
                    }}
                  >
                    ₹0 Included
                  </span>
                </div>

                <h3 style={{ fontSize: '1.15rem', fontWeight: 900, margin: '0 0 0.22rem', letterSpacing: '-0.02em' }}>
                  Built-In Seller Toolkit
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.45 }}>
                  Active by default on every account, including Starter Free.
                </p>

                <ul className="mai-addon-points">
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.42rem' }}>
                    <CheckIcon color="#16a34a" />
                    <span>Live buyer view counter</span>
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.42rem' }}>
                    <CheckIcon color="#16a34a" />
                    <span>Auto-detected local address</span>
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.42rem' }}>
                    <CheckIcon color="#16a34a" />
                    <span>Category bullet templates</span>
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.42rem' }}>
                    <CheckIcon color="#16a34a" />
                    <span>90-day term &amp; 1-click renew</span>
                  </li>
                </ul>
              </div>

              <div>
                <Link
                  href="/dashboard/user"
                  rel="nofollow"
                  className="btn btn-secondary btn-sm"
                  style={{
                    fontWeight: 850,
                    borderRadius: '10px',
                    padding: '0.56rem 1.05rem',
                    fontSize: '0.8rem',
                    color: '#15803d',
                    borderColor: 'rgba(22, 163, 74, 0.38)',
                  }}
                >
                  Open Seller Dashboard &rarr;
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── 4. Side-by-Side 4-Plan Comparison Matrix ── */}
        <div style={{ marginBottom: '2.4rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.1rem' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 850, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'hsl(var(--primary))' }}>
              Specifications
            </span>
            <h2 style={{ fontSize: 'clamp(1.3rem, 2.4vw, 1.7rem)', fontWeight: 900, letterSpacing: '-0.025em', margin: '0.15rem 0 0.2rem' }}>
              Plan Comparison
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--muted)', margin: 0 }}>
              Quotas, photo limits, and feed placement across all four tiers.
            </p>
          </div>

          <div
            className="card"
            style={{
              padding: 0,
              borderRadius: '18px',
              overflow: 'hidden',
              border: '1px solid hsl(var(--border))',
            }}
          >
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '760px' }}>
                <thead>
                  <tr style={{ background: 'hsl(var(--bg-surface))', borderBottom: '1.5px solid hsl(var(--border))' }}>
                    <th style={{ padding: '0.85rem 1.1rem', fontSize: '0.8rem', fontWeight: 850 }}>Feature</th>
                    <th style={{ padding: '0.85rem 0.95rem', fontSize: '0.8rem', fontWeight: 850, color: '#15803d' }}>
                      Starter Free (₹0)
                    </th>
                    <th style={{ padding: '0.85rem 0.95rem', fontSize: '0.8rem', fontWeight: 850, color: '#0369a1' }}>
                      ⚡ Smart (₹{smartMonthly}/mo)
                    </th>
                    <th
                      style={{
                        padding: '0.85rem 0.95rem',
                        fontSize: '0.82rem',
                        fontWeight: 900,
                        color: 'hsl(var(--primary))',
                        background: 'hsl(var(--primary) / 0.08)',
                      }}
                    >
                      💎 Pro Seller (₹{proMonthly}/mo)
                    </th>
                    <th style={{ padding: '0.85rem 0.95rem', fontSize: '0.8rem', fontWeight: 850, color: '#6d28d9' }}>
                      🏢 Business (₹{bizMonthly}/mo)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row, idx) => (
                    <tr
                      key={row.feature}
                      className="mai-compare-row"
                      style={{
                        borderBottom: idx === COMPARISON_ROWS.length - 1 ? 'none' : '1px solid hsl(var(--border) / 0.7)',
                        transition: 'background 0.14s ease',
                      }}
                    >
                      <td style={{ padding: '0.72rem 1.1rem', fontSize: '0.82rem', fontWeight: 750 }}>{row.feature}</td>
                      <td style={{ padding: '0.72rem 0.95rem', fontSize: '0.8rem', fontWeight: 650, color: 'hsl(var(--text-secondary))' }}>
                        {row.free}
                      </td>
                      <td style={{ padding: '0.72rem 0.95rem', fontSize: '0.8rem', fontWeight: 700, color: 'hsl(var(--text-primary))' }}>
                        {row.smart}
                      </td>
                      <td
                        style={{
                          padding: '0.72rem 0.95rem',
                          fontSize: '0.81rem',
                          fontWeight: 800,
                          color: 'hsl(var(--text-primary))',
                          background: 'hsl(var(--primary) / 0.045)',
                        }}
                      >
                        {row.pro}
                      </td>
                      <td style={{ padding: '0.72rem 0.95rem', fontSize: '0.8rem', fontWeight: 750, color: 'hsl(var(--text-primary))' }}>
                        {row.biz}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ── 5. 3-Column Platform Standards Strip ── */}
        <div className="mai-trust-strip-grid">
          <div className="card" style={{ padding: '1.1rem 1.2rem', borderRadius: '16px', border: '1px solid hsl(var(--border))' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
              <CheckIcon color="#16a34a" />
              <h3 style={{ fontSize: '0.9rem', fontWeight: 850, margin: 0 }}>0% Sales Commission</h3>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>
              Buyers contact you directly via phone, WhatsApp, or chat. You keep 100% of every sale.
            </p>
          </div>

          <div className="card" style={{ padding: '1.1rem 1.2rem', borderRadius: '16px', border: '1px solid hsl(var(--border))' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
              <CheckIcon color="#0284c7" />
              <h3 style={{ fontSize: '0.9rem', fontWeight: 850, margin: 0 }}>Encrypted INR Billing</h3>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>
              256-bit SSL payments via Razorpay for UPI, cards, and NetBanking. Card details are never stored.
            </p>
          </div>

          <div className="card" style={{ padding: '1.1rem 1.2rem', borderRadius: '16px', border: '1px solid hsl(var(--border))' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
              <CheckIcon color="#7c3aed" />
              <h3 style={{ fontSize: '0.9rem', fontWeight: 850, margin: 0 }}>Instant Activation &amp; Support</h3>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>
              Upgrades apply right after checkout, covered by our{' '}
              <Link href="/refund-policy" style={{ color: 'hsl(var(--primary))', fontWeight: 750 }}>
                Refund Policy
              </Link>{' '}
              and <a href="mailto:info@myadsindia.com" style={{ color: 'hsl(var(--primary))', fontWeight: 750 }}>info@myadsindia.com</a>.
            </p>
          </div>
        </div>

        {/* ── 6. 2-Column Interactive FAQ Section ── */}
        <section className="mai-faq-shell" aria-label="Plans and Billing FAQs">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.68rem',
                  fontWeight: 850,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'hsl(var(--primary))',
                  marginBottom: '0.25rem',
                }}
              >
                Billing &amp; Quotas
              </span>
              <h2 style={{ fontSize: 'clamp(1.22rem, 2.1vw, 1.5rem)', fontWeight: 900, margin: '0 0 0.35rem', letterSpacing: '-0.025em', lineHeight: 1.2 }}>
                Frequently Asked Questions
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>
                Details on free posting limits, single-ad boosts, billing cycles, and badges.
              </p>
            </div>

            <div
              style={{
                padding: '0.9rem 1rem',
                borderRadius: '14px',
                background: 'hsl(var(--bg-surface) / 0.72)',
                border: '1px solid hsl(var(--border))',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <div style={{ fontSize: '0.8rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                Dealer or bulk listing questions?
              </div>
              <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.48 }}>
                Email our support desk at{' '}
                <a href="mailto:info@myadsindia.com" style={{ color: 'hsl(var(--primary))', fontWeight: 750 }}>
                  info@myadsindia.com
                </a>.
              </p>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.1rem' }}>
                <Link
                  href="/dashboard/user/post"
                  rel="nofollow"
                  className="btn btn-primary btn-sm"
                  style={{ borderRadius: '999px', fontWeight: 800, fontSize: '0.74rem', padding: '0.38rem 0.85rem' }}
                >
                  Post Free Ad
                </Link>
                <Link
                  href="/contact"
                  className="btn btn-secondary btn-sm"
                  style={{ borderRadius: '999px', fontWeight: 750, fontSize: '0.74rem', padding: '0.38rem 0.85rem' }}
                >
                  Contact Support &rarr;
                </Link>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {PRICING_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx
              return (
                <div
                  key={faq.q}
                  style={{
                    borderRadius: '14px',
                    border: isOpen
                      ? '1.5px solid hsl(var(--primary) / 0.48)'
                      : '1px solid hsl(var(--border))',
                    background: isOpen
                      ? 'hsl(var(--bg-card))'
                      : 'hsl(var(--bg-surface) / 0.45)',
                    boxShadow: isOpen ? '0 8px 20px -10px rgba(15, 23, 42, 0.08)' : 'none',
                    overflow: 'hidden',
                    transition: 'all 0.18s ease',
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    style={{
                      width: '100%',
                      padding: '0.88rem 1.05rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      color: 'hsl(var(--text-primary))',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 900,
                          padding: '0.16rem 0.46rem',
                          borderRadius: '7px',
                          background: isOpen ? 'hsl(var(--primary) / 0.14)' : 'hsl(var(--bg-card))',
                          color: isOpen ? 'hsl(var(--primary))' : 'var(--muted)',
                          border: '1px solid hsl(var(--border))',
                          flexShrink: 0,
                        }}
                      >
                        0{idx + 1}
                      </span>
                      <span
                        style={{
                          fontSize: '0.87rem',
                          fontWeight: isOpen ? 850 : 750,
                          color: isOpen ? 'hsl(var(--primary-dark))' : 'hsl(var(--text-primary))',
                          lineHeight: 1.35,
                        }}
                      >
                        {faq.q}
                      </span>
                    </div>

                    <span
                      style={{
                        width: '25px',
                        height: '25px',
                        borderRadius: '50%',
                        background: isOpen ? 'hsl(var(--primary))' : 'hsl(var(--bg-card))',
                        color: isOpen ? '#ffffff' : 'hsl(var(--text-secondary))',
                        border: isOpen ? 'none' : '1px solid hsl(var(--border))',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.7rem',
                        fontWeight: 900,
                        flexShrink: 0,
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'all 0.18s ease',
                      }}
                      aria-hidden="true"
                    >
                      ▼
                    </span>
                  </button>

                  {isOpen && (
                    <div
                      style={{
                        padding: '0 1.05rem 0.95rem 3.15rem',
                        fontSize: '0.82rem',
                        color: 'hsl(var(--text-secondary))',
                        lineHeight: 1.58,
                      }}
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
