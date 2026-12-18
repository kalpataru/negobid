import Link from 'next/link'
import styles from './footer.module.css'
import Logo from '@/components/logo'
import NewsletterForm from '@/components/newsletter-form'
import InstallAppBtn from '@/components/install-app-btn'
import CookieTriggerBtn from '@/components/cookie-trigger-btn'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className={styles.footer}>
      <div className={`${styles.footerTop} container`}>
        <div className={styles.grid}>
          {/* 1. Brand & Operating Entity */}
          <div className={styles.brand}>
            <Link href="/" className={styles.brandLogoLink} aria-label="NegoBid Home">
              <Logo size="medium" lightText />
            </Link>

            <p className={styles.brandDesc}>
              Sellers list their business, display products/services, and bid on buyer requirements to grow revenue and profit. Buyers get competitive bids or negotiate directly with trusted sellers for the lowest price and better quality.
            </p>

            <div className={styles.companyBox}>
              <div className={styles.companyRow}>
                <strong className={styles.companyHighlight}>Biraja Infotech Pvt. Ltd.</strong>
              </div>
              <div className={styles.companyRow}>
                Plot No-N2/38, 2nd Floor, Lane-1, Baramunda, Bhubaneswar – 751003, Odisha
              </div>
              <div className={styles.companyRow}>
                <a href="mailto:support@negobid.com" className={styles.companyEmail}>
                  support@negobid.com
                </a>
              </div>
            </div>

            <div className={styles.trustBadges}>
              <span className={styles.trustBadge}>Masked-Phone RFQs</span>
              <span className={styles.trustBadge}>GST-Verified Suppliers</span>
              <span className={styles.trustBadge}>0% Commission</span>
            </div>
          </div>

          {/* 2. Marketplace Actions (2x2 Grid Slot 1 on Mobile) */}
          <div className={styles.col}>
            <h4 className={styles.colTitle}>Marketplace</h4>
            <ul className={styles.colList}>
              <li><Link href="/businesses">Search Suppliers</Link></li>
              <li><Link href="/businesses?view=sellers">Verified Storefronts</Link></li>
              <li><Link href="/requirements">Live Buyer RFQs</Link></li>
              <li><Link href="/dashboard/user/post?type=SELLER_BUSINESS">List Your Products</Link></li>
              <li><Link href="/dashboard/user/post?type=BUYER_REQUIREMENT">Post Buyer RFQ</Link></li>
              <li><Link href="/pricing">Pricing &amp; Bid Credits</Link></li>
            </ul>
          </div>

          {/* 3. Top B2B Sectors (2x2 Grid Slot 2 on Mobile) */}
          <div className={styles.col}>
            <h4 className={styles.colTitle}>Top Sectors</h4>
            <ul className={styles.colList}>
              <li><Link href="/ads/category/packaging-printing-branding">Packaging &amp; Print</Link></li>
              <li><Link href="/ads/category/industrial-machinery-raw-materials">Industrial &amp; CNC</Link></li>
              <li><Link href="/ads/category/wholesale-apparel-fmcg">Wholesale &amp; Apparel</Link></li>
              <li><Link href="/ads/category/construction-materials-and-tools">Steel &amp; Construction</Link></li>
              <li><Link href="/ads/category/solar-and-energy-equipment">Solar &amp; Clean Energy</Link></li>
              <li><Link href="/ads/category/b2b-services-it-agencies">IT &amp; B2B Agencies</Link></li>
            </ul>
          </div>

          {/* 4. Company & Legal (2x2 Grid Slot 3 & 4 Combined Cleanly on Desktop / Balanced on Mobile) */}
          <div className={styles.col}>
            <h4 className={styles.colTitle}>Company &amp; Help</h4>
            <ul className={styles.colList}>
              <li><Link href="/about">About NegoBid</Link></li>
              <li><Link href="/post-free-ad">How Posting Works</Link></li>
              <li><Link href="/guides">Procurement Guides</Link></li>
              <li><Link href="/faq">Help &amp; FAQ</Link></li>
              <li><Link href="/contact">Contact Support</Link></li>
              <li><Link href="/safety">Trade Safety Rules</Link></li>
            </ul>
          </div>

          <div className={styles.col}>
            <h4 className={styles.colTitle}>Policies &amp; Legal</h4>
            <ul className={styles.colList}>
              <li><Link href="/privacy">Privacy Policy</Link></li>
              <li><Link href="/terms">Terms &amp; Conditions</Link></li>
              <li><Link href="/refund-policy">Refund Policy</Link></li>
              <li><Link href="/guidelines">Listing Guidelines</Link></li>
              <li><Link href="/moderation-policy">Moderation Policy</Link></li>
              <li><CookieTriggerBtn label="Cookie Settings" /></li>
            </ul>
          </div>

          {/* 5. Newsletter & App Card */}
          <div className={`${styles.col} ${styles.newsletterCol}`}>
            <div className={styles.newsletterCard}>
              <h4 className={styles.colTitle}>RFQ &amp; Deal Digest</h4>
              <p className={styles.newsletterDesc}>
                Weekly summary of verified buyer requirements and new manufacturer storefronts.
              </p>
              <NewsletterForm />

              <div className={styles.socialAndAppRow}>
                <div className={styles.socialRow}>
                  <a
                    href="https://linkedin.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialBtn}
                    aria-label="NegoBid on LinkedIn"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                      <rect x="2" y="9" width="4" height="12" />
                      <circle cx="4" cy="4" r="2" />
                    </svg>
                  </a>
                  <a
                    href="https://x.com/NegoBid"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialBtn}
                    aria-label="NegoBid on X"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
                      <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
                    </svg>
                  </a>
                  <a
                    href="https://instagram.com/NegoBid"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialBtn}
                    aria-label="NegoBid on Instagram"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                  </a>
                  <a
                    href="mailto:support@negobid.com"
                    className={styles.socialBtn}
                    aria-label="Email NegoBid Support"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  </a>
                </div>

                <InstallAppBtn
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    color: '#f8fafc',
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                    padding: '0.46rem 0.85rem',
                    borderRadius: '9px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    justifyContent: 'center',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal & Copyright Bar */}
      <div className={styles.footerBottom}>
        <div className={`${styles.bottomInner} container`}>
          <p className={styles.disclaimerText}>
            <strong>Disclaimer:</strong> NegoBid (owned and operated by <strong>Biraja Infotech Pvt. Ltd.</strong>) is an independent B2B requirement bidding and supplier negotiation venue. NegoBid does not take custody of goods or escrow trade payments; buyers and suppliers should verify GSTIN credentials, pilot samples, and commercial terms prior to settlement.
          </p>

          <div className={styles.copyrightRow}>
            <p className={styles.copyrightText}>
              © {year} NegoBid (negobid.com) · Operated by <strong>Biraja Infotech Pvt. Ltd.</strong> All rights reserved.
            </p>
            <div className={styles.originBadge}>
              <svg width="15" height="11" viewBox="0 0 15 11" fill="none" aria-hidden="true" style={{ borderRadius: '2px', flexShrink: 0 }}>
                <rect width="15" height="3.67" fill="#FF9933" />
                <rect y="3.67" width="15" height="3.67" fill="#FFFFFF" />
                <rect y="7.33" width="15" height="3.67" fill="#138808" />
                <circle cx="7.5" cy="5.5" r="1.2" stroke="#1E3A8A" strokeWidth="0.8" />
              </svg>
              <span>Built in India for Global Commerce</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
