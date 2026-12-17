import Link from 'next/link'
import styles from './footer.module.css'
import NewsletterForm from '@/components/newsletter-form'
import InstallAppBtn from '@/components/install-app-btn'
import CookieTriggerBtn from '@/components/cookie-trigger-btn'
import { slugify } from '@/lib/seo'

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.footerTop} container`}>
        <div className={styles.grid}>
          {/* Brand */}
          <div className={styles.brand}>
            <div className={styles.logo}>
              <img src="/logo-icon.png" alt="NegoBid" className={styles.logoIcon} />
              <span className={styles.logoText}>Nego</span>
              <span className={styles.logoBadge} style={{ background: 'linear-gradient(135deg, #1d4ed8, #059669)' }}>Bid</span>
            </div>
            <p className={styles.brandDesc}>
              Two-way B2B &amp; commercial negotiation marketplace. Sellers list verified business details &amp; product catalogs and bid on buyer RFQs; buyers search sellers/products, invite competitive bids, and negotiate live.
            </p>
            <div style={{ fontSize: '0.8rem', color: 'hsl(220 15% 74%)', lineHeight: 1.55, marginTop: '0.65rem', display: 'flex', flexDirection: 'column', gap: '0.28rem' }}>
              <div>🏢 Owned &amp; operated by <strong style={{ color: '#fff' }}>Biraja Infotech Pvt. Ltd.</strong></div>
              <div>📍 Plot No-N2/38, 2nd Floor, Lane-1, Baramunda, Bhubaneswar-751003</div>
              <div>
                ✉️ <a href="mailto:support@negobid.com" style={{ color: 'inherit', textDecoration: 'none' }}>support@negobid.com</a>
              </div>
            </div>
            <div className={styles.trustBadges}>
              <span className={styles.trustBadge}>🎯 Masked RFQ Bidding</span>
              <span className={styles.trustBadge}>🏢 Verified Businesses</span>
              <span className={styles.trustBadge}>🇮🇳 India + 🌍 Global</span>
            </div>
          </div>

          {/* Two-Way Marketplace */}
          <div className={styles.col}>
            <h4 className={styles.colTitle}>Marketplace</h4>
            <ul className={styles.colList}>
              <li><Link href="/businesses">🏢 Search Sellers &amp; Products</Link></li>
              <li><Link href="/requirements">🎯 Live Buyer Requirements (RFQs)</Link></li>
              <li><Link href="/dashboard/user/post?type=SELLER_BUSINESS">📦 List Business &amp; Products</Link></li>
              <li><Link href="/dashboard/user/post?type=BUYER_REQUIREMENT">🔨 Post Requirement for Bids</Link></li>
              {['Packaging, Printing & Branding', 'Industrial, Machinery & Raw Materials', 'Wholesale, Apparel & FMCG', 'B2B Services, IT & Agencies'].map(cat => (
                <li key={cat}>
                  <Link href={`/ads/category/${slugify(cat)}`}>{cat}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company & Guidelines (Column 1 of split) */}
          <div className={styles.col}>
            <h4 className={styles.colTitle}>Company &amp; Help</h4>
            <ul className={styles.colList}>
              <li><Link href="/post-free-ad">How Two-Way Posting Works</Link></li>
              <li><Link href="/guides">Procurement &amp; Verification Guides</Link></li>
              <li><Link href="/about">About Us</Link></li>
              <li><Link href="/contact">Contact Us</Link></li>
              <li><Link href="/pricing">Pricing Plans</Link></li>
              <li><Link href="/faq">FAQ</Link></li>
              <li><Link href="/guidelines">Posting Guidelines</Link></li>
              <li><Link href="/safety">Safety Guidelines</Link></li>
              <li><Link href="/report-abuse">Report Abuse Policy</Link></li>
            </ul>
          </div>

          {/* Policies & Legal (Column 2 of split) */}
          <div className={styles.col}>
            <h4 className={styles.colTitle}>Policies &amp; Legal</h4>
            <ul className={styles.colList}>
              <li><Link href="/prohibited-items">Prohibited Items Policy</Link></li>
              <li><Link href="/moderation-policy">Content Moderation Policy</Link></li>
              <li><Link href="/refund-policy">Refund Policy</Link></li>
              <li><Link href="/privacy">Privacy Policy</Link></li>
              <li><Link href="/cookie-policy">Cookie Policy</Link></li>
              <li><Link href="/terms">Terms &amp; Conditions</Link></li>
              <li><CookieTriggerBtn label="Cookie Preferences" /></li>
            </ul>
          </div>

          {/* Stay Updated (Newsletter + Social + Install Mobile App Button) */}
          <div className={`${styles.col} ${styles.newsletterCol}`}>
            <h4 className={styles.colTitle}>Stay Updated</h4>
            <p className={styles.newsletterDesc}>
              Get live RFQ alerts, verified supplier launches, and B2B deal updates in your inbox.
            </p>
            <NewsletterForm />
            <div className={styles.socialRow}>
              <a href="https://facebook.com/NegoBid" target="_blank" rel="noopener noreferrer" className={styles.socialBtn} aria-label="Facebook">📘</a>
              <a href="https://instagram.com/NegoBid" target="_blank" rel="noopener noreferrer" className={styles.socialBtn} aria-label="Instagram">📸</a>
              <a href="mailto:support@negobid.com" className={styles.socialBtn} aria-label="Email Us">✉️</a>
              <a href="https://x.com/NegoBid" target="_blank" rel="noopener noreferrer" className={styles.socialBtn} aria-label="Twitter/X">🐦</a>
            </div>
            <div style={{ marginTop: '0.85rem' }}>
              <InstallAppBtn
                style={{
                  background: 'linear-gradient(135deg, #1d4ed8, #059669)',
                  color: 'white',
                  border: 'none',
                  padding: '0.5rem 0.95rem',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(29, 78, 216, 0.32)',
                  width: '100%',
                  justifyContent: 'center',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className={styles.footerBottom}>
        <div className={`${styles.bottomInner} container`} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <p style={{ margin: 0, fontSize: '0.76rem', color: 'hsl(220 15% 68%)', lineHeight: 1.5, textAlign: 'left' }}>
              <strong>Disclaimer:</strong> NegoBid (owned and operated by <strong>Biraja Infotech Pvt. Ltd.</strong>) is an independent two-way requirement bidding and business negotiation platform connecting buyers and sellers. NegoBid does not take custody of goods or guarantee third-party performance; parties should verify GSTIN, samples, and commercial terms before payment.
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', width: '100%' }}>
              <p style={{ margin: 0 }}>© {new Date().getFullYear()} NegoBid (negobid.com) · A venture of <strong>Biraja Infotech Pvt. Ltd.</strong> All rights reserved.</p>
            <p className={styles.bottomRight} style={{ margin: 0 }}>
              Built in India 🇮🇳 for Global Business 🌍
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
