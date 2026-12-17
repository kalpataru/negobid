export interface FaqItem {
    q: string
    a: string
}

export interface FaqCategory {
    id: string
    icon: string
    label: string
    items: FaqItem[]
}

export const FAQ_DATA: FaqCategory[] = [
    {
        id: 'general',
        icon: '💡',
        label: 'General & Two-Way Model',
        items: [
            {
                q: 'What is NegoBid?',
                a: 'NegoBid (negobid.com) is an India-first, global-ready two-way Buyer Requirement Bidding (RFQ) and Verified Seller Business Negotiation Marketplace. Business owners and sellers list their company details, GSTIN badges, and negotiable product catalogs while bidding on live buyer requirements; buyers either search verified sellers & products directly or post procurement requirements to compare competitive bids.'
            },
            {
                q: 'How is NegoBid different from traditional B2B lead directories?',
                a: 'Traditional directories sell a buyer’s phone number simultaneously as a "buy lead" to 8–10 sellers, bombarding the buyer with unsolicited calls without structured pricing. On NegoBid, Buyer Requirements default to Masked Phone Privacy—sellers submit structured bids (Unit Rate, Total Price, MOQ, Delivery Days, GST%), and the buyer unlocks direct chat/contact only with shortlisted bidders.'
            },
            {
                q: 'What are the strictly two listing types on NegoBid?',
                a: 'Every listing on NegoBid is strictly either: (1) a Seller Business & Product Listing where manufacturers, wholesalers, distributors, exporters, and service agencies showcase products for buyer inquiries, sample requests, and counter-offers; or (2) a Buyer Requirement (RFQ) where buyers post procurement specs to receive competitive seller bids.'
            },
            {
                q: 'Is NegoBid free to start for both buyers and sellers?',
                a: 'Yes! Buyers can post procurement requirements (RFQs), search sellers and products, and negotiate via structured counter-offers for free. Sellers receive free starter product listing slots and complimentary bid credits to bid on live buyer requirements, with optional Pro/Business upgrades for expanded catalog capacity and spotlight visibility.'
            },
            {
                q: 'Which regions and currencies are supported?',
                a: 'NegoBid covers all 36 Indian States & UTs and 200+ industrial/commercial cities with 15-digit Indian GSTIN support, plus multi-currency deal quotes (INR ₹, USD $, AED, EUR €, GBP £) and Global Export coverage.'
            },
        ]
    },
    {
        id: 'sellers',
        icon: '🏢',
        label: 'For Business Owners & Sellers',
        items: [
            {
                q: 'How do I list my business details and product catalog?',
                a: 'Sign in, configure your Company Name, Business Role (Manufacturer, Wholesaler, Distributor, Exporter, or Service Agency), and 15-digit GSTIN in Profile Settings, then click "+ Post RFQ / Business" and choose Mode 2 (Seller Business & Product Listing). Add your product title, unit rate, MOQ, dispatch lead time, monthly capacity, and product photos.'
            },
            {
                q: 'How can I bid on Buyer Requirement (RFQ) posts?',
                a: 'Visit "/requirements" (Buyer RFQs) to browse live procurement requirements in your category. Open any RFQ and submit your structured commercial bid specifying Unit Price, MOQ, Delivery Days, GST %, Payment Terms, Sample Availability, and Proposal Notes.'
            },
            {
                q: 'How do GST badges and Seller Storefronts work?',
                a: 'Every seller gets a dedicated public Business Storefront (/seller/your-handle) showcasing their company role, masked GSTIN verification badge, active product catalog, and direct "Negotiate / Message Seller" action.'
            },
        ]
    },
    {
        id: 'buyers',
        icon: '🎯',
        label: 'For Buyers, Bidding & Negotiation',
        items: [
            {
                q: 'How do I search for sellers or products and negotiate pricing?',
                a: 'Use the homepage search bar (in "Search Sellers & Products" mode) or visit "/businesses" to filter by product keyword, company name, seller role, state, or GST status. Open any product listing to send a structured Counter-Offer, ask technical questions, request a trial sample, or invite that seller to bid on your RFQ.'
            },
            {
                q: 'How do structured Counter-Offers in live chat work?',
                a: 'Inside any deal chat thread (/dashboard/messages), both buyers and sellers can click "🤝 Offer" to send an interactive Counter-Offer Deal Card containing Rate, Quantity, Unit, Delivery Days, and Payment Terms. The other party can click Accept, Counter Back, or Decline in one tap.'
            },
            {
                q: 'What happens when I shortlist or award a bid on my RFQ?',
                a: 'Clicking "Shortlist & Unlock Chat" opens a dedicated deal negotiation thread with that seller. Clicking "Award Deal" marks the winning quote and generates a clean, printable Proforma Deal Memo / Purchase Order (/dashboard/deals/[bidId]).'
            },
        ]
    },
    {
        id: 'payments',
        icon: '💳',
        label: 'Plans, Boosts & Payments',
        items: [
            {
                q: 'Does NegoBid charge commission on deals closed?',
                a: 'No. NegoBid charges 0% sales or brokerage commission on commercial deals negotiated between buyers and sellers.'
            },
            {
                q: 'How are optional plan upgrades and spotlight boosts billed?',
                a: 'Optional seller plans and featured boosts are processed securely via Razorpay supporting UPI, Credit/Debit Cards, and NetBanking. You can review refund and cancellation terms anytime at /refund-policy.'
            },
        ]
    },
    {
        id: 'safety',
        icon: '🛡️',
        label: 'Verification & Trade Safety',
        items: [
            {
                q: 'What trade safety checks should buyers and sellers follow?',
                a: 'Verify the counterparty’s GSTIN and business details, request trial samples for custom or bulk manufacturing orders, confirm payment milestones and delivery timelines in writing via NegoBid Deal Cards / Proforma Memos, and avoid unverified full advance transfers.'
            },
        ]
    },
]
