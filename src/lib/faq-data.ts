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
        label: 'General & Platform',
        items: [
            {
                q: 'What is MyAdsIndia?',
                a: 'MyAdsIndia is India\'s trusted online classifieds marketplace where individuals, local shopkeepers, property owners, recruiters, and small businesses buy and sell products and services across all 36 states and union territories of India — with zero middleman commissions.'
            },
            {
                q: 'Is MyAdsIndia free to use?',
                a: 'Yes! Browsing listings, messaging sellers, and posting up to 5 standard classified ads every calendar month (with up to 5 active ads and live listing view counts) are 100% free with zero listing fees and 0% commission on sales. Frequent sellers and businesses can optionally upgrade to Smart Seller (₹149/month), Pro Seller (₹299/month), or Business Hub (₹499/month) with 20% savings on annual plans.'
            },
            {
                q: 'Do I need an account to browse ads or send an offer?',
                a: 'No account is needed to search, filter, and view classified listings. However, signing in to a free MyAdsIndia account is required to post ads, send price counter-offers ("Make an Offer"), chat directly with sellers, and save favorite listings.'
            },
            {
                q: 'Which cities and states are covered?',
                a: 'MyAdsIndia covers all 36 states and union territories across India, including major metros (Mumbai, Delhi NCR, Bengaluru, Chennai, Hyderabad, Kolkata, Pune, Ahmedabad, Bhubaneswar) as well as 200+ tier-2 and tier-3 cities and towns.'
            },
            {
                q: 'What product categories are available on MyAdsIndia?',
                a: 'We support Mobiles & Tablets, Electronics & Appliances, Vehicles (Cars, Bikes, Scooters, Commercial), Real Estate (Rent, Sale, Plots & Commercial), Jobs, Home & Furniture, Services, Fashion & Lifestyle, Books, Sports & Hobbies, Pets, and Business & Industrial Equipment.'
            },
        ]
    },
    {
        id: 'posting',
        icon: '📢',
        label: 'Posting & Managing Ads',
        items: [
            {
                q: 'How do I post a free classified ad?',
                a: 'Sign in and click "+ Post Free Ad" in the top navigation bar. Enter a clear title (3–120 characters), select your category, set your price in INR (or choose Free Item / Contact for Price), select your compulsory State and City (or tap Auto-Detect Location), optionally upload up to 5 clear photos (up to 6–10 HD photos on paid plans), and add a brief description. Every user gets 5 free ads per calendar month.'
            },
            {
                q: 'How can I hide my exact address, phone number, or personal details from public ads?',
                a: 'You can unlock the Address & Personal Details Privacy Shield for just ₹99 (one-time pass) — or get it included free with Smart Seller (₹149/mo), Pro Seller (₹299/mo), or Business Hub (₹499/mo). Once unlocked, you can hide your exact locality/street address (showing only City & State), hide your phone/WhatsApp number, mask your name as "Verified Seller", and hide your public profile link either for a specific ad or across all your listings.'
            },
            {
                q: 'How many photos can I upload per listing?',
                a: 'Photos are optional! Starter Free supports up to 5 photos per listing, while Smart Seller allows up to 6 HD photos, Pro Seller up to 8 HD photos, and Business Hub up to 10 high-resolution photos (JPG, PNG, or WebP) per ad.'
            },
            {
                q: 'How long will my ad remain active?',
                a: 'Approved classified ads remain active on MyAdsIndia for 90 days. Before or after expiration, you can renew your ad for another 90 days with 1 click for free from your "My Listings" dashboard, or mark it as SOLD anytime.'
            },
            {
                q: 'Can I edit, boost, or delete my ad after publishing?',
                a: 'Yes. Go to Dashboard → "My Listings" where all action buttons (Edit, Mark Sold, Boost ₹99, and Delete) are available right on your listing card.'
            },
            {
                q: 'Why was my ad rejected or held for review?',
                a: 'Ads may be paused or rejected if they contain prohibited items (weapons, narcotics, counterfeit goods, adult content, unregulated financial schemes), duplicate text, misleading ₹1 spam pricing on high-value items, or scam triggers such as advance-fee QR requests.'
            },
        ]
    },
    {
        id: 'payments',
        icon: '💳',
        label: 'Plans, Boosts & Payments',
        items: [
            {
                q: 'What paid upgrades and seller plans are available?',
                a: 'Alongside Starter Free (₹0 · 5 ads/month · 5 active ads · 5 photos · free live ad views), we offer: (1) Single-Ad Featured Spotlight Boost at ₹99 per ad, (2) Address & Personal Details Privacy Shield at ₹99 (or included free in all paid plans), (3) Smart Seller at ₹149/month (10 ads/mo, 25 active ads, 6 HD photos, 1 free monthly boost, Privacy Shield & Smart Seller badge), (4) Pro Seller at ₹299/month (30 ads/mo, 75 active ads, 8 HD photos, 5 free monthly boosts, Privacy Shield & Pro Seller badge), and (5) Business Hub at ₹499/month (unlimited monthly and active ads, 10 HD photos, 15 free monthly boosts, Privacy Shield & Business Hub badge). All paid plans include an extra 20% discount with annual billing.'
            },
            {
                q: 'How are online payments processed on MyAdsIndia?',
                a: 'All optional plan upgrades and ad boosts are processed securely in Indian Rupees (INR) over PCI-DSS compliant encrypted checkout supporting UPI (GPay, PhonePe, Paytm, BHIM), Credit/Debit Cards, NetBanking, and Wallets. MyAdsIndia never stores your card number, CVV, or UPI PIN.'
            },
            {
                q: 'What is your refund and cancellation policy for paid plans?',
                a: 'You can cancel recurring seller plans anytime prior to the next billing cycle. Full refunds are issued for duplicate charges or non-activation within 24 hours, credited back to your original payment method within 5 to 7 business days as detailed in our Refund Policy (/refund-policy).'
            },
            {
                q: 'Does MyAdsIndia charge commission on items I sell?',
                a: 'Never. MyAdsIndia charges 0% transaction commission. Peer-to-peer sales of physical items, vehicles, or properties happen directly between the buyer and seller.'
            },
        ]
    },
    {
        id: 'buying',
        icon: '🛒',
        label: 'Buying, Offers & Chatting',
        items: [
            {
                q: 'How do I contact a seller or make a price offer?',
                a: 'Open any listing and click "💬 Chat" or "🤝 Make an Offer". Note that you must sign in to your MyAdsIndia account to send an offer or chat in real time—this keeps negotiations authentic and protects sellers from anonymous spam.'
            },
            {
                q: 'Does MyAdsIndia handle buyer-to-seller escrow or shipping?',
                a: 'No. MyAdsIndia acts strictly as an online classifieds intermediary under Section 79 of the IT Act, 2000. All physical inspections, deliveries, and item payments happen directly between buyer and seller. Always inspect items in person before paying.'
            },
            {
                q: 'Can I save listings to review later?',
                a: 'Yes! Click the ❤️ (Save) icon on any ad card or detail page to bookmark it to your Saved Ads list in your account dashboard.'
            },
        ]
    },
    {
        id: 'safety',
        icon: '🛡️',
        label: 'Safety, Scams & Trust',
        items: [
            {
                q: 'What are the golden safety rules when buying locally?',
                a: '1. Meet in a busy, well-lit public place during daylight hours.\n2. Physically inspect and test the item thoroughly before paying.\n3. NEVER send advance token money, courier/customs fees, or scan a UPI QR code/enter a UPI PIN to "receive" money.\n4. Official MyAdsIndia Pro/Boost payments happen ONLY on myadsindia.com via Razorpay Checkout—never via personal WhatsApp payment links.'
            },
            {
                q: 'How do I report a suspicious ad or abusive user?',
                a: 'Click the "🚩 Report This Advertisement" button on any listing page, select the violation reason, and submit. Listings receiving 3 or more community reports are automatically paused pending human Trust & Safety review within 24 hours.'
            },
            {
                q: 'What should I do if I encounter cyber financial fraud?',
                a: 'Report the user immediately on MyAdsIndia so we can block the account, and immediately contact the National Cyber Crime Helpline by dialing 1930 or filing a complaint at cybercrime.gov.in.'
            }
        ]
    },
    {
        id: 'account',
        icon: '👤',
        label: 'Account, Privacy & Legal',
        items: [
            {
                q: 'Is my personal phone number displayed publicly?',
                a: 'You are in full control. Under Dashboard → Profile & Settings, you can toggle "Show Phone Number Publicly" on or off at any time and communicate solely via in-app chat if preferred.'
            },
            {
                q: 'How can I permanently delete my account and personal data?',
                a: 'In compliance with India\'s Digital Personal Data Protection (DPDP) Act, 2023, you can delete your listings anytime or request full account and data erasure by emailing our Grievance Officer at info@myadsindia.com or writing via our Contact Us page (/contact).'
            },
            {
                q: 'How do I submit an intellectual property or legal grievance notice?',
                a: 'Send a formal notice with the listing URL and proof of ownership/authority to info@myadsindia.com or to our registered office at Plot No-N2/38, 2nd Floor, Lane-1, Baramunda, Bhubaneswar-751003, Odisha. Grievances are acknowledged within 24 hours and resolved within 15 days (or 36 hours for emergency statutory takedowns).'
            }
        ]
    }
]
