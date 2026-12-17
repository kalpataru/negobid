'use client'

import { useState } from 'react'
import Link from 'next/link'
import RazorpayCheckoutButton from '@/components/razorpay-checkout-button'

const HERO_PILLS = [
  { label: '₹0 Buyer RFQs Forever', sub: 'Masked phone privacy & bid board' },
  { label: '25 Free Bid Credits', sub: 'Included on every new Seller Storefront' },
  { label: '0% Deal Commission', sub: 'Negotiate directly via chat, phone & WhatsApp' },
  { label: 'Instant Activation', sub: 'UPI, Cards & NetBanking via Razorpay' },
]

const COMPARISON_ROWS = [
  {
    feature: 'Business Storefront (/seller/id)',
    free: 'Included Free',
    smart: 'Included + ⚡ Badge',
    pro: 'Priority + 💎 Pro Badge',
    biz: 'Top Directory + 🏢 Hub Badge',
  },
  {
    feature: 'Active Product & Catalog Listings',
    free: 'Up to 4 Active',
    smart: 'Up to 25 Active',
    pro: 'Up to 75 Active',
    biz: 'Unlimited Catalog',
  },
  {
    feature: '30-Day New Product / RFQ Posts',
    free: '2 Posts / 30 days',
    smart: '15 Posts / 30 days',
    pro: '40 Posts / 30 days',
    biz: 'Unlimited Posts',
  },
  {
    feature: 'RFQ Bid Credits Granted',
    free: '25 Starter Credits',
    smart: '+40 Credits (+120/yr)',
    pro: '+100 Credits (+300/yr)',
    biz: '+300 Credits (+900/yr)',
  },
  {
    feature: 'Buyer RFQ Posting & Comparison',
    free: 'Unlimited Free',
    smart: 'Unlimited Free',
    pro: 'Unlimited Free',
    biz: 'Unlimited Free',
  },
  {
    feature: 'Structured In-Chat Counter-Offers',
    free: 'Included',
    smart: 'Included',
    pro: 'Included + Sample Tracking',
    biz: 'Included + Multi-Currency',
  },
  {
    feature: 'Printable Proforma PO Summary',
    free: 'Included on Award',
    smart: 'Included on Award',
    pro: 'Included + Priority Support',
    biz: 'Included + Export Ready',
  },
  {
    feature: 'HD Product Gallery Photos',
    free: 'Up to 6 Photos',
    smart: 'Up to 8 HD Photos',
    pro: 'Up to 9 HD Photos',
    biz: 'Up to 10 HD Photos',
  },
  {
    feature: 'AI Product & RFQ Copy Studio',
    free: '₹99 per post',
    smart: 'Included Unlimited',
    pro: 'Included Unlimited',
    biz: 'Included Unlimited',
  },
  {
    feature: 'Featured Spotlight Boosts',
    free: '₹99 per boost',
    smart: '1 Boost / month',
    pro: '5 Boosts / month',
    biz: '15 Boosts / month',
  },
  {
    feature: 'Contact & Address Privacy Shield',
    free: '₹99 one-time pass',
    smart: 'Included Free',
    pro: 'Included Free',
    biz: 'Included Free',
  },
  {
    feature: 'Sales or Brokerage Commission',
    free: '0% Forever',
    smart: '0% Forever',
    pro: '0% Forever',
    biz: '0% Forever',
  },
]

const PRICING_FAQS = [
  {
    q: 'Do buyers pay anything to post requirements or negotiate with sellers?',
    a: 'No. Procurement buyers and business owners can post Buyer Requirements (RFQs), keep their phone number masked until they shortlist or award a supplier, compare incoming bids side-by-side, exchange live counter-offers, and generate printable Proforma POs completely free (₹0 forever, 0% commission).',
  },
  {
    q: 'How do RFQ Bid Credits work for sellers?',
    a: 'Every new NegoBid account receives 25 complimentary RFQ Bid Credits so you can immediately submit competitive quotes on live Buyer Requirement posts. Upgrading to Smart Seller (+40), Pro Seller (+100), or Business Hub (+300) adds fresh Bid Credits right away, or you can grab a ₹299 pack of 25 non-expiring Bid Credits anytime.',
  },
  {
    q: 'What is the difference between listing my business profile and listing products?',
    a: 'In your Profile Settings, you set up your permanent Business Storefront (Company Name, Business Type, GSTIN, MOQ, Lead Time, and Service Coverage). Then, each product or service you publish appears both in your Storefront Product Catalog and in NegoBid search results so buyers can discover you either by Seller Name or by Product.',
  },
  {
    q: 'How much do I save with Annual Billing?',
    a: 'Choosing Yearly Billing saves 20% across all paid seller plans and triples your upfront Bid Credit grant: Smart Seller is ₹119/mo (₹1,428/yr with +120 Bid Credits), Pro Seller is ₹239/mo (₹2,868/yr with +300 Bid Credits), and Business Hub is ₹399/mo (₹4,788/yr with +900 Bid Credits).',
  },
  {
    q: 'Does NegoBid take any cut or brokerage on closed B2B orders?',
    a: 'Zero. NegoBid charges 0% commission on every order, bid award, and counter-offer settlement. All commercial payments and deliveries happen directly between verified buyer and seller.',
  },
  {
    q: 'Which payment methods are supported and how fast do plans activate?',
    a: 'Checkout runs securely via Razorpay supporting all UPI apps (GPay, PhonePe, Paytm, BHIM), Debit/Credit Cards (RuPay, Visa, Mastercard), and Indian NetBanking. Your Seller Badge, catalog limits, and Bid Credits activate immediately after payment verification.',
  },
]

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly')
  const isYearly = billingCycle === 'yearly'

  return (
    <div
      style={{
        background: 'hsl(var(--bg))',
        color: 'hsl(var(--text-primary))',
        paddingBottom: '4.5rem',
      }}
    >
      {/* Top Warm Light Hero Banner */}
      <section
        style={{
          background:
            'radial-gradient(900px 380px at 15% 0%, hsl(25 95% 53% / 0.11), transparent 65%), radial-gradient(850px 380px at 85% 5%, hsl(220 85% 50% / 0.09), transparent 65%), linear-gradient(180deg, #ffffff 0%, hsl(36 30% 97.5%) 100%)',
          borderBottom: '1px solid hsl(var(--border))',
          padding: 'clamp(2.5rem, 5vw, 4rem) 0 clamp(2.25rem, 4vw, 3.25rem)',
        }}
      >
        <div className="container">
          <div style={{ maxWidth: '940px', margin: '0 auto', textAlign: 'center' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.38rem 0.95rem',
                borderRadius: '999px',
                background: 'hsl(var(--primary) / 0.1)',
                border: '1px solid hsl(var(--primary) / 0.25)',
                color: 'hsl(20 90% 40%)',
                fontSize: '0.8rem',
                fontWeight: 800,
                letterSpacing: '0.03em',
                textTransform: 'uppercase',
                marginBottom: '1rem',
              }}
            >
              <span>🤝</span> Transparent B2B Storefront &amp; RFQ Bidding Plans
            </div>

            <h1
              style={{
                fontSize: 'clamp(2rem, 4vw, 3.1rem)',
                fontWeight: 900,
                lineHeight: 1.15,
                letterSpacing: '-0.03em',
                color: 'hsl(var(--text-primary))',
                marginBottom: '0.9rem',
              }}
            >
              Scale Your{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, hsl(25 95% 48%), hsl(340 82% 52%))',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Seller Product Catalog
              </span>{' '}
              &amp; Win More{' '}
              <span style={{ color: 'hsl(var(--secondary))' }}>Buyer RFQs</span>
            </h1>

            <p
              style={{
                fontSize: 'clamp(1rem, 1.5vw, 1.14rem)',
                lineHeight: 1.65,
                color: 'hsl(var(--text-secondary))',
                maxWidth: '760px',
                margin: '0 auto 1.75rem',
              }}
            >
              Post Buyer Requirements free forever, launch your verified Business Storefront at{' '}
              <strong>₹0</strong> with <strong>25 free Bid Credits</strong>, and upgrade only when
              you want larger product catalogs, priority directory visibility, and higher bidding
              volume — always at <strong>0% commission</strong>.
            </p>

            {/* Quick Value Pills */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '0.75rem',
                marginBottom: '2rem',
                textAlign: 'left',
              }}
            >
              {HERO_PILLS.map(item => (
                <div
                  key={item.label}
                  style={{
                    background: '#ffffff',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '14px',
                    padding: '0.8rem 1rem',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.9rem',
                      fontWeight: 800,
                      color: 'hsl(var(--text-primary))',
                      marginBottom: '0.15rem',
                    }}
                  >
                    ✓ {item.label}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>
                    {item.sub}
                  </div>
                </div>
              ))}
            </div>

            {/* Monthly / Annual Billing Switch */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem',
                borderRadius: '999px',
                background: '#ffffff',
                border: '1.5px solid hsl(var(--border-strong))',
                boxShadow: 'var(--shadow-sm)',
              }}
              role="tablist"
              aria-label="Select monthly or yearly billing"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isYearly}
                onClick={() => setBillingCycle('monthly')}
                style={{
                  padding: '0.55rem 1.25rem',
                  borderRadius: '999px',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  background: !isYearly
                    ? 'linear-gradient(135deg, hsl(var(--primary)), hsl(18 92% 48%))'
                    : 'transparent',
                  color: !isYearly ? '#ffffff' : 'hsl(var(--text-secondary))',
                  transition: 'all 0.2s ease',
                }}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isYearly}
                onClick={() => setBillingCycle('yearly')}
                style={{
                  padding: '0.55rem 1.25rem',
                  borderRadius: '999px',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  background: isYearly
                    ? 'linear-gradient(135deg, hsl(var(--primary)), hsl(18 92% 48%))'
                    : 'transparent',
                  color: isYearly ? '#ffffff' : 'hsl(var(--text-secondary))',
                  transition: 'all 0.2s ease',
                }}
              >
                Yearly Billing
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 900,
                    padding: '0.16rem 0.5rem',
                    borderRadius: '999px',
                    background: isYearly ? 'rgba(255,255,255,0.22)' : 'hsl(145 70% 38% / 0.12)',
                    color: isYearly ? '#ffffff' : 'hsl(145 75% 28%)',
                  }}
                >
                  SAVE 20% + 3× CREDITS
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main 4-Column Seller & Business Plan Grid */}
      <section className="container" style={{ marginTop: '2.5rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(295px, 1fr))',
            gap: '1.35rem',
            alignItems: 'stretch',
          }}
        >
          {/* Tier 1: Starter Free */}
          <div
            style={{
              background: '#ffffff',
              border: '1.5px solid hsl(var(--border))',
              borderRadius: '20px',
              padding: '1.75rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '0.75rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    padding: '0.25rem 0.65rem',
                    borderRadius: '999px',
                    background: 'hsl(var(--bg-subtle))',
                    color: 'hsl(var(--text-secondary))',
                    border: '1px solid hsl(var(--border))',
                  }}
                >
                  FREE FOREVER
                </span>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'hsl(var(--text-muted))' }}>
                  Buyers &amp; New Sellers
                </span>
              </div>

              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                Starter Storefront
              </h2>
              <p
                style={{
                  fontSize: '0.9rem',
                  color: 'hsl(var(--text-secondary))',
                  marginBottom: '1.2rem',
                  minHeight: '44px',
                }}
              >
                Launch your business profile, list core products, and bid on live buyer RFQs.
              </p>

              <div
                style={{
                  paddingBottom: '1.15rem',
                  marginBottom: '1.15rem',
                  borderBottom: '1px solid hsl(var(--border))',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem' }}>
                  <span style={{ fontSize: '2.35rem', fontWeight: 900, letterSpacing: '-0.03em' }}>
                    ₹0
                  </span>
                  <span style={{ fontSize: '0.9rem', color: 'hsl(var(--text-muted))', fontWeight: 600 }}>
                    / forever
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'hsl(145 72% 30%)', fontWeight: 700, marginTop: '0.25rem' }}>
                  Includes 25 Free RFQ Bid Credits
                </div>
              </div>

              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: '0 0 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                  fontSize: '0.92rem',
                  color: 'hsl(var(--text-secondary))',
                }}
              >
                <li>✅ Public Business Storefront &amp; Profile</li>
                <li>✅ <strong>Up to 4 Active</strong> Product / RFQ Listings</li>
                <li>✅ <strong>25 Starter Bid Credits</strong> to quote RFQs</li>
                <li>✅ Unlimited Free Buyer RFQ Posting</li>
                <li>✅ Structured In-Chat Counter-Offers</li>
                <li>✅ Up to 6 Photos per Product</li>
                <li>✅ <strong>0% Commission</strong> on closed deals</li>
              </ul>
            </div>

            <Link
              href="/dashboard/user/post"
              className="btn btn-secondary"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '0.85rem 1rem',
                borderRadius: '12px',
                fontWeight: 800,
              }}
            >
              Start Free Storefront &rarr;
            </Link>
          </div>

          {/* Tier 2: Smart Seller */}
          <div
            style={{
              background: '#ffffff',
              border: '1.5px solid hsl(var(--border-strong))',
              borderRadius: '20px',
              padding: '1.75rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '0.75rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    padding: '0.25rem 0.65rem',
                    borderRadius: '999px',
                    background: 'hsl(220 85% 50% / 0.1)',
                    color: 'hsl(var(--secondary))',
                    border: '1px solid hsl(220 85% 50% / 0.22)',
                  }}
                >
                  ⚡ SMART SELLER
                </span>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'hsl(var(--text-muted))' }}>
                  Growing Suppliers
                </span>
              </div>

              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                Smart Seller
              </h2>
              <p
                style={{
                  fontSize: '0.9rem',
                  color: 'hsl(var(--text-secondary))',
                  marginBottom: '1.2rem',
                  minHeight: '44px',
                }}
              >
                Expand your active catalog to 25 products with AI copy tools and extra bid credits.
              </p>

              <div
                style={{
                  paddingBottom: '1.15rem',
                  marginBottom: '1.15rem',
                  borderBottom: '1px solid hsl(var(--border))',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem' }}>
                  <span style={{ fontSize: '2.35rem', fontWeight: 900, letterSpacing: '-0.03em' }}>
                    ₹{isYearly ? '119' : '149'}
                  </span>
                  <span style={{ fontSize: '0.9rem', color: 'hsl(var(--text-muted))', fontWeight: 600 }}>
                    / month
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'hsl(var(--secondary))', fontWeight: 700, marginTop: '0.25rem' }}>
                  {isYearly
                    ? 'Billed ₹1,428/yr (Save ₹360) · +120 Bid Credits'
                    : 'Billed monthly · +40 RFQ Bid Credits'}
                </div>
              </div>

              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: '0 0 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                  fontSize: '0.92rem',
                  color: 'hsl(var(--text-secondary))',
                }}
              >
                <li>⚡ <strong>Smart Seller Badge</strong> on Store &amp; Quotes</li>
                <li>✅ <strong>Up to 25 Active</strong> Product Listings</li>
                <li>✅ <strong>+{isYearly ? '120' : '40'} RFQ Bid Credits</strong> added instantly</li>
                <li>✅ 15 New Product / RFQ Posts per 30 days</li>
                <li>✅ <strong>AI Product Copy &amp; Image Studio</strong></li>
                <li>✅ <strong>1 Featured Spotlight Boost</strong> / month</li>
                <li>✅ Contact &amp; Address <strong>Privacy Shield</strong></li>
              </ul>
            </div>

            <RazorpayCheckoutButton
              amountInPaise={isYearly ? 142800 : 14900}
              planType="SMART_SELLER"
              planName={isYearly ? 'NegoBid Smart Seller (Annual)' : 'NegoBid Smart Seller (Monthly)'}
              description={
                isYearly
                  ? 'Smart Seller Annual Plan — 25 Active Products & +120 Bid Credits'
                  : 'Smart Seller Monthly Plan — 25 Active Products & +40 Bid Credits'
              }
              label={isYearly ? 'Upgrade to Smart (₹1,428/yr)' : 'Upgrade to Smart (₹149/mo)'}
              className="btn btn-secondary"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '0.85rem 1rem',
                borderRadius: '12px',
                fontWeight: 800,
                borderColor: 'hsl(var(--secondary))',
                color: 'hsl(var(--secondary))',
              }}
            />
          </div>

          {/* Tier 3: Pro Seller (Most Popular — Warm Saffron Highlight) */}
          <div
            style={{
              background: 'linear-gradient(180deg, #fffaf5 0%, #ffffff 36%)',
              border: '2px solid hsl(var(--primary))',
              borderRadius: '20px',
              padding: '1.75rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 16px 36px -12px hsl(25 95% 53% / 0.22)',
              position: 'relative',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '0.75rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 900,
                    padding: '0.28rem 0.75rem',
                    borderRadius: '999px',
                    background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(340 80% 55%))',
                    color: '#ffffff',
                  }}
                >
                  🔥 MOST POPULAR
                </span>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'hsl(20 90% 42%)' }}>
                  💎 Pro Badge
                </span>
              </div>

              <h2 style={{ fontSize: '1.4rem', fontWeight: 900, marginBottom: '0.35rem' }}>
                Pro Verified Seller
              </h2>
              <p
                style={{
                  fontSize: '0.9rem',
                  color: 'hsl(var(--text-secondary))',
                  marginBottom: '1.2rem',
                  minHeight: '44px',
                }}
              >
                Built for active wholesalers, manufacturers &amp; distributors bidding daily on RFQs.
              </p>

              <div
                style={{
                  paddingBottom: '1.15rem',
                  marginBottom: '1.15rem',
                  borderBottom: '1px solid hsl(25 90% 50% / 0.2)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem' }}>
                  <span
                    style={{
                      fontSize: '2.45rem',
                      fontWeight: 900,
                      letterSpacing: '-0.03em',
                      color: 'hsl(20 92% 44%)',
                    }}
                  >
                    ₹{isYearly ? '239' : '299'}
                  </span>
                  <span style={{ fontSize: '0.9rem', color: 'hsl(var(--text-muted))', fontWeight: 600 }}>
                    / month
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'hsl(20 90% 40%)', fontWeight: 800, marginTop: '0.25rem' }}>
                  {isYearly
                    ? 'Billed ₹2,868/yr (Save ₹720) · +300 Bid Credits'
                    : 'Billed monthly · +100 RFQ Bid Credits'}
                </div>
              </div>

              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: '0 0 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                  fontSize: '0.92rem',
                  color: 'hsl(var(--text-primary))',
                }}
              >
                <li>💎 <strong>Pro Seller Badge</strong> + Priority Trust Rank</li>
                <li>✅ <strong>Up to 75 Active</strong> Product Catalog Items</li>
                <li>✅ <strong>+{isYearly ? '300' : '100'} RFQ Bid Credits</strong> added instantly</li>
                <li>✅ Priority Placement in <strong>Seller Directory</strong></li>
                <li>✅ Printable <strong>Proforma PO</strong> &amp; Sample Quotes</li>
                <li>✅ <strong>5 Featured Spotlight Boosts</strong> / month</li>
                <li>✅ AI Studio + Up to 9 HD Photos / Product</li>
              </ul>
            </div>

            <RazorpayCheckoutButton
              amountInPaise={isYearly ? 286800 : 29900}
              planType="PRO_SELLER"
              planName={isYearly ? 'NegoBid Pro Seller (Annual)' : 'NegoBid Pro Seller (Monthly)'}
              description={
                isYearly
                  ? 'Pro Seller Annual Plan — 75 Active Products & +300 Bid Credits'
                  : 'Pro Seller Monthly Plan — 75 Active Products & +100 Bid Credits'
              }
              label={isYearly ? 'Get Pro Seller (₹2,868/yr)' : 'Get Pro Seller (₹299/mo)'}
              className="btn btn-primary"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '0.9rem 1rem',
                borderRadius: '12px',
                fontWeight: 800,
              }}
            />
          </div>

          {/* Tier 4: Business & Export Hub */}
          <div
            style={{
              background: '#ffffff',
              border: '1.5px solid hsl(var(--border-strong))',
              borderRadius: '20px',
              padding: '1.75rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '0.75rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    padding: '0.25rem 0.65rem',
                    borderRadius: '999px',
                    background: 'hsl(222 45% 12%)',
                    color: '#ffffff',
                  }}
                >
                  🏢 BUSINESS HUB
                </span>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'hsl(var(--text-muted))' }}>
                  Factories &amp; Exporters
                </span>
              </div>

              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                Business &amp; Export Hub
              </h2>
              <p
                style={{
                  fontSize: '0.9rem',
                  color: 'hsl(var(--text-secondary))',
                  marginBottom: '1.2rem',
                  minHeight: '44px',
                }}
              >
                Unlimited product catalog SKU capacity, high-volume RFQ bidding, and global export quotes.
              </p>

              <div
                style={{
                  paddingBottom: '1.15rem',
                  marginBottom: '1.15rem',
                  borderBottom: '1px solid hsl(var(--border))',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem' }}>
                  <span style={{ fontSize: '2.35rem', fontWeight: 900, letterSpacing: '-0.03em' }}>
                    ₹{isYearly ? '399' : '499'}
                  </span>
                  <span style={{ fontSize: '0.9rem', color: 'hsl(var(--text-muted))', fontWeight: 600 }}>
                    / month
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', fontWeight: 700, marginTop: '0.25rem' }}>
                  {isYearly
                    ? 'Billed ₹4,788/yr (Save ₹1,200) · +900 Bid Credits'
                    : 'Billed monthly · +300 RFQ Bid Credits'}
                </div>
              </div>

              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: '0 0 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                  fontSize: '0.92rem',
                  color: 'hsl(var(--text-secondary))',
                }}
              >
                <li>🏢 <strong>Business Hub Badge</strong> across NegoBid</li>
                <li>✅ <strong>Unlimited</strong> Product Catalog &amp; RFQs</li>
                <li>✅ <strong>+{isYearly ? '900' : '300'} RFQ Bid Credits</strong> added instantly</li>
                <li>✅ Multi-Currency Export Quotes (INR/USD/AED/EUR)</li>
                <li>✅ Top Pan-India B2B Directory Placement</li>
                <li>✅ <strong>15 Featured Spotlight Boosts</strong> / month</li>
                <li>✅ Up to 10 HD Photos / Product + Privacy Shield</li>
              </ul>
            </div>

            <RazorpayCheckoutButton
              amountInPaise={isYearly ? 478800 : 49900}
              planType="BUSINESS_HUB"
              planName={isYearly ? 'NegoBid Business Hub (Annual)' : 'NegoBid Business Hub (Monthly)'}
              description={
                isYearly
                  ? 'Business Hub Annual Plan — Unlimited Catalog & +900 Bid Credits'
                  : 'Business Hub Monthly Plan — Unlimited Catalog & +300 Bid Credits'
              }
              label={isYearly ? 'Unlock Business Hub (₹4,788/yr)' : 'Unlock Business Hub (₹499/mo)'}
              className="btn"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '0.85rem 1rem',
                borderRadius: '12px',
                fontWeight: 800,
                background: 'hsl(222 45% 13%)',
                color: '#ffffff',
                border: '1px solid hsl(222 45% 13%)',
              }}
            />
          </div>
        </div>
      </section>

      {/* Pay-As-You-Go Add-Ons + Dedicated Buyer Zero-Cost Assurance */}
      <section className="container" style={{ marginTop: '3rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {/* Add-on 1: 25 Bid Credits Top-up Pack */}
          <div
            style={{
              background: '#ffffff',
              border: '1.5px solid hsl(var(--border))',
              borderRadius: '18px',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1rem',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-block',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  padding: '0.22rem 0.65rem',
                  borderRadius: '999px',
                  background: 'hsl(var(--primary) / 0.12)',
                  color: 'hsl(20 90% 40%)',
                  marginBottom: '0.65rem',
                }}
              >
                PAY-AS-YOU-GO BIDDING
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.75rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>25 RFQ Bid Credits Pack</h3>
                <span style={{ fontSize: '1.5rem', fontWeight: 900, color: 'hsl(20 90% 44%)' }}>₹299</span>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'hsl(var(--text-secondary))', marginTop: '0.45rem' }}>
                Need extra quotes without a monthly plan? Add <strong>25 non-expiring Bid Credits</strong>{' '}
                to submit commercial proposals with MOQ, delivery timelines, and terms on live Buyer RFQs.
              </p>
            </div>
            <RazorpayCheckoutButton
              amountInPaise={29900}
              planType="BID_CREDITS_PACK"
              planName="NegoBid 25 RFQ Bid Credits Pack"
              description="One-time top-up of 25 non-expiring RFQ Bid Credits"
              label="Buy 25 Bid Credits (₹299)"
              className="btn btn-primary"
              compactFeedback
              style={{ width: '100%', justifyContent: 'center', borderRadius: '11px', fontWeight: 800 }}
            />
          </div>

          {/* Add-on 2: Single Spotlight Boost */}
          <div
            style={{
              background: '#ffffff',
              border: '1.5px solid hsl(var(--border))',
              borderRadius: '18px',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1rem',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-block',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  padding: '0.22rem 0.65rem',
                  borderRadius: '999px',
                  background: 'hsl(220 85% 50% / 0.1)',
                  color: 'hsl(var(--secondary))',
                  marginBottom: '0.65rem',
                }}
              >
                INSTANT VISIBILITY
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.75rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Product / Urgent RFQ Boost</h3>
                <span style={{ fontSize: '1.5rem', fontWeight: 900, color: 'hsl(var(--secondary))' }}>₹99</span>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'hsl(var(--text-secondary))', marginTop: '0.45rem' }}>
                Pin a newly posted Seller Product or Urgent Buyer Requirement to the top{' '}
                <strong>Featured Spotlight</strong> feed and unlock AI Copy &amp; Image Studio for that post.
              </p>
            </div>
            <RazorpayCheckoutButton
              amountInPaise={9900}
              planType="POST_AD_BOOST"
              planName="NegoBid Single Spotlight Boost + AI Studio Pass"
              description="Pre-paid Featured Spotlight Boost + AI Studio credit for your next post"
              label="Buy Spotlight Boost Credit (₹99)"
              className="btn btn-secondary"
              compactFeedback
              style={{
                width: '100%',
                justifyContent: 'center',
                borderRadius: '11px',
                fontWeight: 800,
                borderColor: 'hsl(var(--secondary))',
                color: 'hsl(var(--secondary))',
              }}
            />
          </div>

          {/* Add-on 3: Business Privacy Shield */}
          <div
            style={{
              background: '#ffffff',
              border: '1.5px solid hsl(var(--border))',
              borderRadius: '18px',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1rem',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-block',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  padding: '0.22rem 0.65rem',
                  borderRadius: '999px',
                  background: 'hsl(145 70% 38% / 0.12)',
                  color: 'hsl(145 75% 28%)',
                  marginBottom: '0.65rem',
                }}
              >
                ONE-TIME PRIVACY PASS
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.75rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Contact Privacy Shield</h3>
                <span style={{ fontSize: '1.5rem', fontWeight: 900, color: 'hsl(145 75% 28%)' }}>₹99</span>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'hsl(var(--text-secondary))', marginTop: '0.45rem' }}>
                Keep your direct phone number and street locality hidden on public product listings so
                buyers negotiate strictly inside NegoBid Deal Chat until you choose to share contact details.
              </p>
            </div>
            <RazorpayCheckoutButton
              amountInPaise={9900}
              planType="PRIVACY_SHIELD"
              planName="NegoBid Contact & Address Privacy Shield"
              description="One-time Privacy Shield unlock (already included free in Smart, Pro & Business Hub)"
              label="Unlock Privacy Shield (₹99)"
              className="btn btn-secondary"
              compactFeedback
              style={{ width: '100%', justifyContent: 'center', borderRadius: '11px', fontWeight: 800 }}
            />
          </div>
        </div>

        {/* Dedicated Procurement Buyer Banner */}
        <div
          style={{
            marginTop: '1.75rem',
            background:
              'linear-gradient(135deg, hsl(220 85% 98%) 0%, #ffffff 50%, hsl(28 95% 97%) 100%)',
            border: '1.5px solid hsl(var(--border-strong))',
            borderRadius: '20px',
            padding: 'clamp(1.35rem, 3vw, 2rem)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.25rem',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ maxWidth: '780px' }}>
            <div
              style={{
                fontSize: '0.76rem',
                fontWeight: 800,
                color: 'hsl(var(--secondary))',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '0.35rem',
              }}
            >
              🎯 Sourcing Products or Raw Materials as a Buyer?
            </div>
            <h3 style={{ fontSize: '1.35rem', fontWeight: 900, marginBottom: '0.35rem' }}>
              Posting Buyer Requirements (RFQs) &amp; Comparing Bids is ₹0 Free Forever
            </h3>
            <p style={{ fontSize: '0.95rem', color: 'hsl(var(--text-secondary))', margin: 0 }}>
              Specify your target quantity, budget, and delivery city — verified sellers compete with
              structured quotes while your phone stays masked until you shortlist or award a supplier.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <Link
              href="/dashboard/user/post?type=BUYER_REQUIREMENT"
              className="btn btn-primary"
              style={{ borderRadius: '12px', padding: '0.8rem 1.35rem', fontWeight: 800 }}
            >
              Post a Buyer Requirement Free &rarr;
            </Link>
            <Link
              href="/businesses"
              className="btn btn-secondary"
              style={{ borderRadius: '12px', padding: '0.8rem 1.2rem', fontWeight: 700 }}
            >
              Browse Verified Sellers
            </Link>
          </div>
        </div>
      </section>

      {/* Full Feature Comparison Matrix */}
      <section className="container" style={{ marginTop: '3.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <h2 style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2rem)', fontWeight: 900, marginBottom: '0.4rem' }}>
            Side-by-Side Plan Comparison
          </h2>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.98rem' }}>
            Compare Storefront features, Product Catalog limits, and RFQ Bid Credit allowances across every tier.
          </p>
        </div>

        <div
          style={{
            background: '#ffffff',
            border: '1.5px solid hsl(var(--border))',
            borderRadius: '20px',
            overflowX: 'auto',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <table
            style={{
              width: '100%',
              minWidth: '760px',
              borderCollapse: 'collapse',
              textAlign: 'left',
              fontSize: '0.93rem',
            }}
          >
            <thead>
              <tr
                style={{
                  background: 'hsl(var(--bg-subtle))',
                  borderBottom: '1.5px solid hsl(var(--border))',
                }}
              >
                <th style={{ padding: '1.05rem 1.25rem', fontWeight: 800 }}>Marketplace Capability</th>
                <th style={{ padding: '1.05rem 1rem', fontWeight: 800 }}>Starter (₹0)</th>
                <th style={{ padding: '1.05rem 1rem', fontWeight: 800, color: 'hsl(var(--secondary))' }}>
                  Smart (₹{isYearly ? '119' : '149'})
                </th>
                <th
                  style={{
                    padding: '1.05rem 1rem',
                    fontWeight: 900,
                    color: 'hsl(20 92% 42%)',
                    background: 'hsl(25 95% 53% / 0.07)',
                  }}
                >
                  Pro Seller (₹{isYearly ? '239' : '299'})
                </th>
                <th style={{ padding: '1.05rem 1rem', fontWeight: 800 }}>
                  Business Hub (₹{isYearly ? '399' : '499'})
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row, idx) => (
                <tr
                  key={row.feature}
                  style={{
                    borderBottom:
                      idx === COMPARISON_ROWS.length - 1 ? 'none' : '1px solid hsl(var(--border))',
                  }}
                >
                  <td style={{ padding: '0.95rem 1.25rem', fontWeight: 700, color: 'hsl(var(--text-primary))' }}>
                    {row.feature}
                  </td>
                  <td style={{ padding: '0.95rem 1rem', color: 'hsl(var(--text-secondary))' }}>{row.free}</td>
                  <td style={{ padding: '0.95rem 1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>
                    {row.smart}
                  </td>
                  <td
                    style={{
                      padding: '0.95rem 1rem',
                      fontWeight: 700,
                      color: 'hsl(var(--text-primary))',
                      background: 'hsl(25 95% 53% / 0.04)',
                    }}
                  >
                    {row.pro}
                  </td>
                  <td style={{ padding: '0.95rem 1rem', fontWeight: 700, color: 'hsl(var(--text-primary))' }}>
                    {row.biz}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="container" style={{ marginTop: '3.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <h2 style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2rem)', fontWeight: 900, marginBottom: '0.4rem' }}>
            Pricing &amp; Bidding FAQs
          </h2>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.98rem' }}>
            Clear answers on Bid Credits, Storefront Catalogs, GST Verification, and 0% commission deals.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
            gap: '1.15rem',
          }}
        >
          {PRICING_FAQS.map(item => (
            <div
              key={item.q}
              style={{
                background: '#ffffff',
                border: '1px solid hsl(var(--border))',
                borderRadius: '16px',
                padding: '1.35rem 1.45rem',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <h3
                style={{
                  fontSize: '1.03rem',
                  fontWeight: 800,
                  marginBottom: '0.5rem',
                  color: 'hsl(var(--text-primary))',
                }}
              >
                {item.q}
              </h3>
              <p
                style={{
                  fontSize: '0.92rem',
                  lineHeight: 1.65,
                  color: 'hsl(var(--text-secondary))',
                  margin: 0,
                }}
              >
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
