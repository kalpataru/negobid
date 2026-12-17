export interface BuyerGuideSection {
  heading: string
  paragraphs: string[]
  checklist?: string[]
}

export interface BuyerGuideFaq {
  q: string
  a: string
}

export interface BuyerGuideArticle {
  slug: string
  title: string
  shortTitle: string
  category: string
  categorySlug: string
  icon: string
  readTimeMinutes: number
  updatedDate: string
  excerpt: string
  seoDescription: string
  keyTakeaways: string[]
  sections: BuyerGuideSection[]
  redFlags: string[]
  faqs: BuyerGuideFaq[]
}

export const BUYER_GUIDES: BuyerGuideArticle[] = [
  {
    slug: 'gstin-supplier-verification-b2b-procurement-checklist',
    title: 'How to Verify Indian Manufacturers, Wholesalers & 15-Digit GSTIN Before Placing Bulk B2B Orders',
    shortTitle: 'GSTIN & Supplier Verification Guide',
    category: 'B2B Trust & GST',
    categorySlug: 'packaging-printing-branding',
    icon: '✅',
    readTimeMinutes: 5,
    updatedDate: '2026-12-17',
    excerpt:
      'Step-by-step B2B checklist to verify a seller’s active GSTIN status, legal trade name, business role (Manufacturer vs. Trader), and bank account match before releasing advance payment.',
    seoDescription:
      'Verify Indian B2B suppliers and manufacturers using 15-digit GSTIN lookup, trade name bank account matching, and sample inspection on NegoBid.',
    keyTakeaways: [
      'Match the seller’s 15-digit GSTIN legal/trade name on services.gst.gov.in against the company bank account beneficiary name.',
      'Check HSN/SAC filing regularity and Principal Place of Business before approving high-value manufacturing orders.',
      'Differentiate direct Manufacturers from Wholesalers and Traders using NegoBid’s Business Role tags and sample dispatch checks.',
      'Keep all counter-offers, delivery lead times, and GST percentages documented inside NegoBid Deal Cards and Proforma Memos.',
    ],
    sections: [
      {
        heading: '1. Verify 15-Digit GSTIN Active Status & Filing Track Record',
        paragraphs: [
          'Before releasing a purchase advance to a new manufacturer or wholesale supplier, look up their 15-character GSTIN on the official GST Portal (Search Taxpayer). Confirm that the GSTIN status is Active, check the Constitution of Business (Proprietorship, Partnership, Pvt. Ltd., LLP), and review the GSTR-1 / GSTR-3B filing table to ensure returns are filed consistently.',
          'Ensure the Principal Nature of Business (Factory / Manufacturing, Wholesale Business, or Works Contract) aligns with what the seller claims on their NegoBid Business Storefront.',
        ],
        checklist: [
          'GSTIN status is Active (not Suspended or Cancelled suo-motu).',
          'Legal Name or Trade Name matches the Proforma Invoice / Deal Memo.',
          'Current account beneficiary name matches the registered Trade Name.',
        ],
      },
      {
        heading: '2. Request Trial Samples & Lock Specs via Counter-Offer Cards',
        paragraphs: [
          'For custom packaging, textiles, raw materials, or industrial components, use NegoBid’s Sample Request tab to inspect physical GSM, dimensions, print finish, or tolerance before committing to full MOQ production.',
        ],
      },
    ],
    redFlags: [
      'Seller asks for NEFT/UPI transfer into an unrelated personal savings account instead of the company current account.',
      'Refuses to issue a proper GST tax invoice with valid HSN/SAC code.',
    ],
    faqs: [
      {
        q: 'Why does NegoBid mask part of a seller’s GSTIN publicly?',
        a: 'Publicly masking middle characters prevents automated scraping while showing verified state code and checksum badge; full GST details are exchanged inside your unlocked Deal Room and Proforma PO.',
      },
    ],
  },
  {
    slug: 'how-to-write-buyer-rfq-compare-seller-bids',
    title: 'How to Post High-Response Buyer Requirements (RFQs) & Compare Seller Bids Without Spam Calls',
    shortTitle: 'Buyer RFQ & Bid Comparison Guide',
    category: 'Buyer RFQs',
    categorySlug: 'industrial-machinery-raw-materials',
    icon: '🎯',
    readTimeMinutes: 5,
    updatedDate: '2026-12-17',
    excerpt:
      'Learn how to structure procurement specs, target quantity, delivery timelines, and masked phone privacy on NegoBid to attract 3–8 accurate seller bids.',
    seoDescription:
      'How to post B2B buyer requirements (RFQs) on NegoBid with masked phone privacy and compare seller unit prices, MOQ, GST, and delivery timelines.',
    keyTakeaways: [
      'Specify exact material grade, dimensions, required quantity + unit, and delivery PIN/city so sellers quote accurate landed rates.',
      'Keep Masked Phone Privacy ON so sellers submit structured bids first instead of making 20 unscheduled calls.',
      'Compare bids side-by-side by Lowest Unit Price and Fastest Delivery Days before unlocking chat with your top 2–3 bidders.',
    ],
    sections: [
      {
        heading: '1. Include Clear Commercial & Technical Specifications',
        paragraphs: [
          'Sellers give their sharpest factory pricing when your RFQ eliminates guesswork. Mention exact quantity (e.g., 5,000 Boxes or 500 T-Shirts), material grade/GSM, printing or customization requirements, and expected delivery city.',
        ],
      },
    ],
    redFlags: [
      'Vague one-word titles without quantity or city that force sellers to Pad quotes with safety margins.',
    ],
    faqs: [
      {
        q: 'When can a bidding seller see my phone number?',
        a: 'Only after you click "Shortlist & Unlock Chat" or "Award Deal" on that specific seller’s bid.',
      },
    ],
  },
  {
    slug: 'sample-approval-moq-counter-offer-negotiation-guide',
    title: 'Mastering B2B Price, MOQ & Lead-Time Negotiation Using Structured Counter-Offer Cards',
    shortTitle: 'MOQ & Counter-Offer Negotiation',
    category: 'Deal Negotiation',
    categorySlug: 'wholesale-apparel-fmcg',
    icon: '🤝',
    readTimeMinutes: 4,
    updatedDate: '2026-12-17',
    excerpt:
      'How buyers and sellers negotiate unit rates, volume slabs, dispatch timelines, and 30/70 milestone payment terms cleanly inside NegoBid Deal Chat.',
    seoDescription:
      'Negotiate B2B bulk pricing, MOQ, dispatch lead time, and payment terms using structured counter-offer deal cards on NegoBid.',
    keyTakeaways: [
      'Propose realistic target unit prices tied to higher order quantity or repeat monthly volume.',
      'Use NegoBid’s in-chat Counter-Offer Deal Card to lock Rate, Quantity, Dispatch Days, and Payment Terms in a single click.',
    ],
    sections: [
      {
        heading: '1. Trade Volume & Payment Clarity for Better Unit Pricing',
        paragraphs: [
          'Manufacturers often reduce unit rates by 6%–15% when buyers step up from minimum MOQ to standard batch sizes or offer clean milestone payment terms (e.g., 30% Advance, 70% Before Dispatch upon video/photo inspection).',
        ],
      },
    ],
    redFlags: [
      'Verbal-only price promises outside the Deal Card without clarifying whether 18% GST and freight are included.',
    ],
    faqs: [
      {
        q: 'Can both buyers and sellers send counter-offers inside chat?',
        a: 'Yes! Click the "🤝 Offer" button inside any NegoBid conversation to propose or revise price, quantity, delivery days, and payment terms.',
      },
    ],
  },
  {
    slug: 'proforma-invoice-payment-terms-b2b-deal-safety',
    title: 'Proforma Deal Memos, Milestone Payments & Safe B2B Settlement Practices',
    shortTitle: 'Proforma PO & Payment Safety',
    category: 'B2B Payments',
    categorySlug: 'b2b-services-it-agencies',
    icon: '📄',
    readTimeMinutes: 5,
    updatedDate: '2026-12-17',
    excerpt:
      'Best practices for awarding RFQ deals, generating your NegoBid Proforma Purchase Order, and structuring safe milestone payments.',
    seoDescription:
      'Generate printable Proforma Purchase Orders on NegoBid and structure safe B2B milestone payments with verified Indian and global suppliers.',
    keyTakeaways: [
      'Click "Award Deal" on the winning bid to generate a timestamped Proforma Deal Memo / Purchase Order PDF.',
      'Use milestone-based B2B payment terms (e.g., 30% with PO, 70% against pre-dispatch inspection / LR copy) for first-time suppliers.',
    ],
    sections: [
      {
        heading: '1. Lock Commercial Terms in a Printable Proforma PO',
        paragraphs: [
          'Once commercial terms are agreed, awarding the bid on NegoBid automatically compiles buyer details, seller GSTIN, unit rate, GST breakdown, delivery days, and payment terms into a printable Proforma Deal Memo.',
        ],
      },
    ],
    redFlags: [
      'Requests to scan a UPI QR code or enter a UPI PIN to "receive" a refund or sample deposit.',
    ],
    faqs: [
      {
        q: 'Does NegoBid charge any brokerage when I generate a Proforma PO?',
        a: 'Zero. Proforma Deal Memo generation is included at 0% transaction commission.',
      },
    ],
  },
  {
    slug: 'custom-packaging-oem-private-label-sourcing-india',
    title: 'Custom Packaging & Private-Label OEM Manufacturing Checklist: GSM, Tooling, Cylinder Costs & QC Sign-Off',
    shortTitle: 'Custom Packaging & OEM Sourcing Guide',
    category: 'Packaging, Printing & Branding',
    categorySlug: 'packaging-printing-branding',
    icon: '📦',
    readTimeMinutes: 6,
    updatedDate: '2026-12-10',
    excerpt:
      'How D2C brands, FMCG distributors, and exporters specify Burst Factor (BF), micron thickness, rotogravure cylinder ownership, and golden-sample tolerances before awarding bulk OEM contracts.',
    seoDescription:
      'Complete custom packaging and private-label OEM sourcing checklist for Indian buyers: specify GSM, Burst Factor, micron barrier films, cylinder ownership, and golden-sample QC.',
    keyTakeaways: [
      'Specify Virgin vs Recycled Kraft GSM and Burst Factor (BF 22–28) explicitly in your Packaging RFQ so quotes are apples-to-apples.',
      'Clarify one-time rotogravure cylinder or die-plate tooling ownership upfront in NegoBid Deal Chat.',
      'Retain a signed golden master sample from the pilot lot to benchmark color ΔE and seal integrity on repeat runs.',
    ],
    sections: [
      {
        heading: '1. Writing Apples-to-Apples Packaging & OEM Specifications',
        paragraphs: [
          'Ambiguous specs like "good quality 5-ply box" produce wildly different supplier quotes. Always state outer/inner dimensions (L × W × H in mm), ply count, paper GSM per flute/liner, Burst Factor (BF), and print finish (Flexo, Offset laminated, or Matte BOPP).',
        ],
        checklist: [
          'Exact dimensions, tolerances (±2 mm), and target box payload weight in kg',
          'Food-contact or FSSAI barrier film compliance for pouches & containers',
          'Separate line items for unit price, tooling/cylinder fee, and freight to destination PIN code',
        ],
      },
    ],
    redFlags: [
      'Supplier refuses to state paper Burst Factor (BF) or film micron thickness in writing on the quote.',
      'Demanding 100% upfront bulk payment before dispatching a physical die-cut or pouch pilot sample.',
    ],
    faqs: [
      {
        q: 'Who owns custom printing cylinders or moulds in an OEM order?',
        a: 'When you pay a separate one-time cylinder or mould fee, document in your NegoBid Counter-Offer or Proforma PO that the tooling remains buyer property reserved exclusively for your brand.',
      },
    ],
  },
  {
    slug: 'export-incoterms-multi-currency-b2b-quotation-guide',
    title: 'Cross-Border & Multi-Currency B2B Quotations: EXW, FOB, CIF, Packing Lists & Export Compliance',
    shortTitle: 'Export Quotes & Incoterms Guide',
    category: 'Industrial, Machinery & Raw Materials',
    categorySlug: 'industrial-machinery-raw-materials',
    icon: '🌍',
    readTimeMinutes: 7,
    updatedDate: '2026-12-12',
    excerpt:
      'A practical reference for Indian exporters and international buyers negotiating multi-currency quotes (INR, USD, AED, EUR, GBP), Incoterms 2020 responsibilities, and pre-shipment inspection.',
    seoDescription:
      'Learn how to structure cross-border B2B quotations on NegoBid using EXW, FOB, and CIF Incoterms, multi-currency pricing, IEC verification, and pre-shipment inspection.',
    keyTakeaways: [
      'Always pair multi-currency unit rates (USD/AED/EUR) with an explicit Incoterm (EXW Factory, FOB Nhava Sheva/Chennai, or CIF Destination Port).',
      'Verify IEC (Import Export Code), AD Code registration, and HS-code classification before finalizing export Proforma Invoices.',
      'Use third-party pre-shipment inspection (SGS, Bureau Veritas, Intertek) for container-load cross-border orders.',
    ],
    sections: [
      {
        heading: '1. Choosing the Right Incoterm in Seller Bids & Counter-Offers',
        paragraphs: [
          'When quoting global buyers on NegoBid, specify whether your price is Ex-Works (EXW), Free On Board (FOB Indian Port) inclusive of origin customs & THC, or CIF (Cost, Insurance & Freight) to the buyer port.',
        ],
        checklist: [
          'Confirm 6-digit / 8-digit HS Code, palletization specs (ISPM-15 fumigated pallets), and net/gross carton weights',
          'Agree on payment instrument: Irrevocable LC at Sight, TT split against Bill of Lading scan, or ECGC-backed terms',
        ],
      },
    ],
    redFlags: [
      'Quoting export USD/EUR rates without stating whether freight, origin customs, or marine insurance (EXW vs FOB vs CIF) are included.',
      'Requesting wire remittance to an unverified personal bank account instead of an AD-Code registered corporate current account.',
    ],
    faqs: [
      {
        q: 'Which currencies are supported on NegoBid RFQs and Business Listings?',
        a: 'NegoBid supports INR (₹), USD ($), AED, EUR (€), and GBP (£) across both Seller Product Catalogs and Buyer Requirement RFQs.',
      },
    ],
  },
]

const LEGACY_GUIDES_ARCHIVE: BuyerGuideArticle[] = [
  {
    slug: 'used-car-rc-challan-inspection-checklist-india',
    title: 'Used Car Buying & RC Transfer Inspection Checklist in India: Parivahan, Hypothecation & Mechanical Verification',
    shortTitle: 'Used Car & RC Inspection Guide',
    category: 'Vehicles',
    categorySlug: 'vehicles',
    icon: '🚗',
    readTimeMinutes: 7,
    updatedDate: '2026-12-01',
    excerpt:
      'Step-by-step guide to verifying Vahan RC ownership, active bank hypothecation, pending e-Challans, odometer tampering, and Form 29/30 RTO transfer rules before buying a second-hand car in India.',
    seoDescription:
      'Complete Indian used car inspection checklist: verify Parivahan RC status, bank hypothecation NOC (Form 35), pending e-Challans, accident signs, and RTO ownership transfer.',
    keyTakeaways: [
      'Always match the seller’s government photo ID (Aadhaar/PAN/DL) against the registered owner name on the mParivahan app before negotiating.',
      'Check active bank hypothecation (HP) on the RC; if financed, insist on an original bank NOC and dual signed Form 35 copies.',
      'Verify pending traffic e-Challans on echallan.parivahan.gov.in and confirm valid Third-Party or Comprehensive Insurance.',
      'Never hand over full payment without signing Form 29, Form 30, and a dated Delivery Note recording exact handover time.',
    ],
    sections: [
      {
        heading: '1. Verify Ownership & Hypothecation on Parivahan / mParivahan',
        paragraphs: [
          'Before scheduling a test drive or discussing final price, ask for the vehicle registration number, chassis last five digits, and engine last five digits. Enter these details on the official Government of India Vahan portal or mParivahan mobile application to confirm the exact registered owner name, registration date, fuel norm (BS4 or BS6), fitness validity, and serial owner count (First Owner, Second Owner, etc.).',
          'Pay close attention to the "Financier / Hypothecated To" field. Many used cars in India still carry an active hypothecation entry on the smart-card RC even after the owner finishes paying EMIs. If a bank or NBFC name appears on Vahan, the seller must provide an original Bank No-Objection Certificate (NOC) and two signed copies of Form 35—note that bank NOCs typically expire 90 days after issuance.',
        ],
        checklist: [
          'Physical Smart Card RC or DigiLocker verified RC matching physical Chassis (VIN) stamping under the seat/bonnet.',
          'Serial ownership number matches what the seller claimed in the classified listing.',
          'Road Tax status marked PAID (especially important when buying commercial-turned-private or inter-state vehicles).',
          'Pollution Under Control (PUC) certificate valid on the date of inspection.',
        ],
      },
      {
        heading: '2. Clear Pending e-Challans, Blacklist Status & Inter-State NOC Rules',
        paragraphs: [
          'Unpaid speed-camera and red-light e-Challans remain tied to the registration number and block RTO ownership transfer under updated Motor Vehicles rules. Visit echallan.parivahan.gov.in to look up state police and central traffic portal dues. Ensure the seller settles every pending challan—including ones referred to Virtual Court—before finalizing your purchase.',
          'If you plan to buy a vehicle registered in another Indian state (for example, buying a DL-registered car to drive permanently in Karnataka, Maharashtra, or Odisha), remember that re-registration and pro-rata state life-time road tax payment are mandatory beyond 11 months, alongside an inter-state RTO NOC (Form 28) and police NCRB clearance.',
        ],
      },
      {
        heading: '3. Physical Body, Flood Damage, Engine & Odometer Inspection',
        paragraphs: [
          'Inspect the vehicle exclusively in bright daylight on dry pavement—never in a dark basement parking lot or during heavy rain. Check panel gaps around the bonnet, boot lid, and all four doors. Open the boot carpet and inspect the spare-wheel well for crumple repairs, fresh welds, or rust, which indicate rear-end collision or flood submersion.',
          'Look for silt residue under seat rails, musty cabin odor, fogged headlamp assemblies, or mismatched manufacturing dates etched on window glass panes. During a 15-minute cold-start and highway test drive, check for blue or thick white exhaust smoke, steering pull on braking, clutch slippage in third gear, and smooth automatic gearbox shifts.',
          'Cross-check odometer readings against authorized service center history invoices and tyre manufacturing DOT week/year codes. A four-year-old car claiming 18,000 km on brand-new replacement tyres with worn brake-pedal rubber is a classic sign of odometer rollback.',
        ],
        checklist: [
          'Cold-start engine check: smooth idle without knocking, warning lights turning off within 3 seconds.',
          'AC compressor cooling test in peak afternoon heat plus heater core check.',
          'All tyres (including spare) have even tread wear; uneven inner wear signals suspension or chassis alignment damage.',
          'Authorized workshop service bills verifying periodic oil changes and actual kilometer progression.',
        ],
      },
      {
        heading: '4. Safe Payment, Form 29/30 Execution & Delivery Note Protection',
        paragraphs: [
          'Complete payment via traceable bank transfer (IMPS, NEFT, or RTGS) directly into the registered RC owner’s bank account—never transfer money to a third-party relative or broker account without written authorization. Both buyer and seller should sign a stamped Vehicle Sale Agreement and a Delivery Note stating the exact date and minute the buyer took physical custody of the car.',
          'Submit RTO transfer forms (Form 29 in duplicate and Form 30) or complete Aadhaar e-Sign online transfer on Parivahan immediately, and transfer the motor insurance policy into your name within 14 days of sale—otherwise own-damage insurance claims can be rejected even if the policy is unexpired.',
        ],
      },
    ],
    redFlags: [
      'Seller claims to be an Army/CISF officer transferred urgently and offers to ship the car via courier after a ₹5,000 gate-pass fee.',
      'Seller refuses to meet at their home/office or refuses authorized service-center history verification.',
      'Photocopy RC only—seller claims original RC is "lost" or "with an agent" without an official police FIR and duplicate RC receipt.',
      'Chassis stamping under the hood/floor looks ground down, re-welded, or freshly painted over.',
    ],
    faqs: [
      {
        q: 'Who is legally responsible for accidents after a used car is handed over before RTO transfer finishes?',
        a: 'Courts and police primarily look at the registered RC owner until RTO transfer completes, though a signed, timestamped Delivery Note with buyer ID proof and witness signatures provides critical legal evidence of custody handover. Always initiate Parivahan transfer on the day of sale.',
      },
      {
        q: 'How long do I have to transfer car insurance into my name?',
        a: 'Under Indian motor insurance rules, the buyer must apply to transfer the existing insurance policy within 14 days of the date of transfer/sale agreement so own-damage coverage remains valid.',
      },
    ],
  },
  {
    slug: 'avoid-upi-qr-code-advance-payment-scams-classifieds',
    title: 'How to Spot & Avoid UPI QR Code, Fake Courier & Advance-Payment Scams on Indian Classifieds',
    shortTitle: 'UPI & QR Scam Safety Guide',
    category: 'Safety & Trust',
    categorySlug: 'electronics',
    icon: '🛡️',
    readTimeMinutes: 6,
    updatedDate: '2026-12-01',
    excerpt:
      'Learn how scammers misuse UPI Collect requests, QR codes, fake airport/army courier receipts, and screen-sharing apps—and follow 5 golden rules to keep every rupee safe.',
    seoDescription:
      'Protect yourself while buying or selling online in India: recognize UPI PIN/QR receive-money scams, fake courier booking frauds, and OTP phishing.',
    keyTakeaways: [
      'You NEVER need to scan a QR code or enter your UPI PIN to RECEIVE money into your bank account.',
      'Never pay advance "token", "gate-pass", "army canteen", or "courier insurance" fees before inspecting an item face-to-face.',
      'Keep initial negotiations inside NegoBid secure in-app chat so suspicious accounts can be flagged and blocked.',
      'Report cyber fraud immediately on the Government of India National Cyber Crime Helpline 1930 or cybercrime.gov.in.',
    ],
    sections: [
      {
        heading: '1. The "Scan QR Code to Receive Money" Fraud (Targets Sellers)',
        paragraphs: [
          'One of the most common frauds targeting first-time sellers in India happens within minutes of posting a sofa, fridge, mobile phone, or bike. An eager caller agrees to your exact asking price without bargaining, claims their shop boy or driver will pick up the item in an hour, and sends a WhatsApp QR code or UPI Collect notification claiming you need to scan it to "accept" the advance payment.',
          'Remember the fundamental rule of NPCI Unified Payments Interface (UPI): scanning a QR code and entering your 4-digit or 6-digit UPI PIN ONLY deducts money FROM your bank account. To receive money, the sender simply transfers funds to your mobile number, UPI ID, or bank account—zero action or PIN entry is ever required from the receiver. Fraudsters often send ₹1 or ₹10 first to build trust, then send a ₹15,000 debit QR code immediately afterward.',
        ],
        checklist: [
          'Never scan any QR code sent by a buyer over chat or WhatsApp.',
          'Read UPI notification screens carefully: "Pay ₹10,000" or "Decline / Pay" means money is leaving your account.',
          'Never install remote screen-sharing apps (AnyDesk, TeamViewer, QuickSupport, RustDesk) asked for "payment verification".',
        ],
      },
      {
        heading: '2. Underpriced Gadgets, Airport Customs & Transfer Impersonation Scams (Targets Buyers)',
        paragraphs: [
          'On the buyer side, scammers post luxury items—such as an iPhone 15 Pro for ₹22,000, a Royal Enfield Classic 350 for ₹48,000, or a MacBook Air for ₹19,000—priced 50% to 70% below real local market value to trigger urgency. When contacted, the fraudster claims they work at an airport customs warehouse, defence cantonment, or outstation office and cannot meet in person, offering "free home delivery" once you pay a ₹1,500 to ₹4,000 courier booking or gate-pass charge.',
          'They often send convincingly photoshopped ID cards, parcel packing videos, and fake courier airway bills. The moment you pay the first small fee, another caller posing as a delivery executive demands ₹6,500 "refundable GST/insurance deposit", escalating losses rapidly.',
        ],
      },
      {
        heading: '3. Safe Face-to-Face Meeting Protocol for Indian Buyers & Sellers',
        paragraphs: [
          'Local peer-to-peer classifieds work best when transactions happen in person inside your own city. Choose well-lit, CCTV-monitored public locations during daytime—such as a shopping mall food court, metro station concourse, bank branch lobby, or authorized brand service center (ideal for checking smartphones and laptops).',
          'For bulky household items like beds, washing machines, or air conditioners where home pickup is necessary, ensure at least one family member, neighbor, or building security guard is present, verify buyer movement at the society gate, and release the item only after checking your own bank app directly (never rely solely on an SMS screenshot, as fake payment-success screenshot apps exist).',
        ],
        checklist: [
          'Open your official bank app or BHIM/GPay/PhonePe statement and verify the credited ledger balance yourself.',
          'Do not trust SMS alerts from normal 10-digit mobile numbers pretending to be bank credit alerts.',
          'Keep screenshots of listing details and chat history until the transaction concludes smoothly.',
        ],
      },
      {
        heading: '4. What to Do Immediately If You Suspect or Encounter Cyber Fraud',
        paragraphs: [
          'If you spot a suspicious listing or message on NegoBid, click the "Report Ad" or "Report Seller" button immediately so our moderation team can freeze the account. If money has already been transferred to a fraudulent account, time is critical: call the Government of India Cyber Crime Helpline at 1930 within the "Golden Hour" (first 1–2 hours) so nodal bank officers can place a lien freeze on the recipient bank layer before cash withdrawal, and file an official complaint at cybercrime.gov.in.',
        ],
      },
    ],
    redFlags: [
      'Price is 50%+ cheaper than average second-hand rates in your city.',
      'Buyer agrees to buy an expensive item sight-unseen without asking a single question about condition.',
      'Counterparty refuses voice/in-person verification and insists on "delivery only after token courier fee".',
      'Anyone asking for an OTP, UPI PIN, CVV, or screen-share session.',
    ],
    faqs: [
      {
        q: 'Is it safe to share my UPI ID or bank account number to receive payment in person?',
        a: 'Sharing your UPI VPA (e.g., name@okaxis) or bank account + IFSC after inspecting the item in person is safe for receiving funds—as long as you never enter your UPI PIN, never approve a "Collect/Pay" request, and never share any OTP.',
      },
      {
        q: 'Why does NegoBid hide free sellers’ public phone numbers by default?',
        a: 'Keeping phone numbers and external links hidden on standard free listings protects everyday Indian users from automated WhatsApp QR-scam bots and spam callers, letting you screen genuine buyers safely inside in-app chat first.',
      },
    ],
  },
  {
    slug: 'house-rent-flat-verification-agreement-checklist-india',
    title: 'House Rent & Flat Verification Guide in India: Owner Proof, Deposit Safety & 11-Month Leave and Licence Checklist',
    shortTitle: 'House Rent & Flat Verification Guide',
    category: 'Real Estate',
    categorySlug: 'real-estate',
    icon: '🏠',
    readTimeMinutes: 7,
    updatedDate: '2026-12-01',
    excerpt:
      'Essential checklist for tenants and landlords across Indian cities: avoid "visiting-card fee" rental scams, verify electricity bill ownership, document flat defects, and draft fair security-deposit clauses.',
    seoDescription:
      'Renting a flat or house in India? Verify genuine property ownership, avoid visiting-pass scams, check society maintenance rules, and draft a clear 11-month rent agreement.',
    keyTakeaways: [
      'Never pay ₹1,000–₹3,000 "visiting gate pass" or "profile registration" fees before touring a rental flat in person.',
      'Cross-check the landlord’s name on the latest BESCOM/MSEDCL/TPCODL/BSES electricity bill or municipal property tax receipt.',
      'Record a timestamped walkthrough video of walls, taps, geysers, and meter readings on move-in day to protect your security deposit.',
      'Clearly specify notice period, lock-in months, painting deduction limits, and maintenance split in a written Rent / Leave & Licence Agreement.',
    ],
    sections: [
      {
        heading: '1. Avoid the "Visiting Card / Gate-Pass Fee" Rental Scam',
        paragraphs: [
          'In high-demand rental markets like Bengaluru, Mumbai, Pune, Gurugram, Noida, Hyderabad, and Bhubaneswar, scammers copy attractive furnished apartment photos and list a 2 BHK in a prime locality at half the prevailing rent. When tenants inquire, the caller claims dozens of families want the flat and demands ₹1,500 or ₹2,000 for a "society visiting pass" before sharing the building location or showing the flat.',
          'Legitimate Indian house owners, housing societies, and genuine local brokers NEVER charge money merely to unlock a door and show a vacant flat. Always visit the property physically first, talk to the building watchman or society office, and inspect the unit inside before paying any token or brokerage.',
        ],
      },
      {
        heading: '2. Verify Landlord Ownership & Sub-Letting Authority',
        paragraphs: [
          'Before paying a token deposit, confirm that the person signing the agreement is the lawful owner—or holds a valid registered Power of Attorney (PoA) from an NRI/outstation owner. The simplest, non-intrusive verification is checking the latest monthly electricity bill, piped-gas bill, society maintenance invoice, or municipal holding/property tax receipt, and matching that name against the landlord’s PAN card (which you also need if claiming HRA tax exemption above ₹1,00,000 annual rent).',
          'Avoid undocumented sub-letting from outgoing tenants without the landlord’s written consent, as societies routinely deny move-in gate passes if police tenant verification and owner NOC are missing.',
        ],
        checklist: [
          'Owner name matches latest state electricity discom bill and society maintenance ledger.',
          'Confirm zero unpaid electricity, water, or piped-gas arrears on the meter up to your move-in date.',
          'Ask clearly about society rules regarding bachelors, pets, guest entry, two-wheeler/car parking slots, and move-in/move-out charges.',
        ],
      },
      {
        heading: '3. Physical Flat Inspection: Water Supply, Dampness & Mobile Network',
        paragraphs: [
          'During your visit, check practical livability factors that photos never reveal: turn on bathroom showers and kitchen taps to test water pressure and confirm whether water is 24x7 municipal/borewell or dependent on paid tankers during April–June summer months. Inspect bedroom corners, false ceilings, and wardrobe backs for monsoon seepage or fungal dampness.',
          'Check 5G/4G cellular reception and fiber broadband availability inside every room (especially important if working from home), verify DG power backup coverage for fans/routers, and check day-time traffic or construction noise.',
        ],
      },
      {
        heading: '4. Security Deposit Protection & 11-Month Rent Agreement Essentials',
        paragraphs: [
          'Pay token advance and security deposit exclusively via bank transfer or crossed cheque—never undocumented cash—with the narration "Security Deposit for Flat [No.]". Ensure your 11-month Rent Agreement (or e-Registered Leave and Licence Agreement in states like Maharashtra) explicitly lists:',
        ],
        checklist: [
          'Exact monthly rent, due date, and whether monthly society maintenance is included or paid separately.',
          'Exact refundable security deposit amount, timeline for refund on key handover, and exact cap (if any) on standard repainting/cleaning charges.',
          'Lock-in period (if applicable), standard 1-month or 2-month notice period for both parties, and annual escalation percentage (typically 5%–8%).',
          'Annexure inventory signed by both parties listing fans, lights, geysers, AC units, modular kitchen chimney, and exact key sets handed over.',
        ],
      },
    ],
    redFlags: [
      'Caller refuses physical flat viewing unless you pay a "refundable visiting/society entry card fee" via UPI.',
      'Person taking the security deposit is neither the owner named on the electricity bill nor holds a notarized/registered PoA.',
      'Agreement omits refund terms for the security deposit or hides a 12-month lock-in penalty in fine print.',
    ],
    faqs: [
      {
        q: 'Why are most residential rent agreements in India drafted for 11 months?',
        a: 'Under Section 17 of the Registration Act, 1908, lease agreements for 12 months or longer require mandatory sub-registrar registration and higher stamp duty, whereas 11-month residential agreements (outside specific state Leave & Licence mandates like Maharashtra) can be executed swiftly on appropriate state e-Stamp paper with witnesses.',
      },
      {
        q: 'When Do I Need the Landlord’s PAN Card for Income Tax HRA?',
        a: 'If your total annual house rent exceeds ₹1,00,000 (₹8,334/month) and you claim House Rent Allowance (HRA) under the old tax regime, your employer requires rent receipts along with the landlord’s valid PAN.',
      },
    ],
  },
  {
    slug: 'used-smartphone-iphone-android-imei-inspection-guide-india',
    title: 'Buying a Used Smartphone in India: CEIR IMEI Blacklist Check, Battery Health, Display & Bill Verification',
    shortTitle: 'Used Smartphone & IMEI Check Guide',
    category: 'Mobiles',
    categorySlug: 'mobiles',
    icon: '📱',
    readTimeMinutes: 6,
    updatedDate: '2026-12-01',
    excerpt:
      'How to verify a pre-owned iPhone or 5G Android phone in 10 minutes: Government Sanchar Saathi / CEIR stolen-IMEI lookup, original OLED vs cheap LCD replacement check, and EMI-lock warning signs.',
    seoDescription:
      'Complete Indian guide to checking a second-hand mobile phone: dial *#06#, verify IMEI on Sanchar Saathi CEIR, test original display, cameras, and check finance/EMI lock.',
    keyTakeaways: [
      'Dial *#06# and verify both Dual-SIM IMEIs on the DoT Sanchar Saathi (CEIR) portal to ensure the phone is not reported lost or stolen.',
      'Check for hidden NBFC/Bajaj/Samsung Finance Knox or Device Admin EMI locks before factory-resetting and paying.',
      'Match the IMEI on the screen, SIM tray etching, original box label, and GST tax invoice.',
      'Ensure the seller signs out of Apple iCloud (Find My iPhone OFF) or Google FRP account and completes a full factory reset in front of you.',
    ],
    sections: [
      {
        heading: '1. Verify Dual-SIM IMEI Status on Government Sanchar Saathi (CEIR)',
        paragraphs: [
          'The single biggest risk when buying a second-hand phone without proper checks is inadvertently purchasing a lost, stolen, or police-blocked handset. Dial *#06# on the phone keypad to pull up IMEI 1 and IMEI 2. Match these 15-digit numbers against Settings > About Phone, the micro-laser engraving on the SIM card tray (on iPhones and flagship Androids), the retail box sticker, and the original GST purchase invoice.',
          'Next, verify the IMEI via the Department of Telecommunications (DoT) Sanchar Saathi / CEIR (Central Equipment Identity Register) KYM (Know Your Mobile) service. It confirms whether the manufacturer/model matches the IMEI and ensures the device is not blacklisted by Indian telecom networks.',
        ],
        checklist: [
          'IMEI 1 and IMEI 2 match across *#06#, original box, and GST invoice.',
          'CEIR / Know Your Mobile lookup returns "Valid" matching the exact brand and model name.',
          'Insert your own active Jio/Airtel/Vi 5G SIM card and place a 60-second voice call plus mobile-data test.',
        ],
      },
      {
        heading: '2. Check for Hidden Zero-Downpayment Finance / EMI Device Locks',
        paragraphs: [
          'Millions of smartphones in India are purchased on consumer-durable EMI loans where financier lock software (such as Samsung Knox Guard, FinancePlus, TVS Credit, Bajaj Finserv, or Android Enterprise Device Owner management) is pre-enrolled. If a borrower sells the phone mid-loan and stops paying EMIs, the financier remotely bricks the phone within weeks—even after a normal factory reset.',
          'On Android, open Settings > Security > Device Admin Apps (and Settings > Accounts / Work Profile) to ensure the device says "This device is NOT managed by an organization". On Samsung phones, verify there is no Knox Guard enrollment notice. Always inspect the GST invoice payment mode: if it lists NBFC hypothecation/finance, ask to see the closed loan Foreclosure / NOC certificate inside the seller’s loan app.',
        ],
      },
      {
        heading: '3. Spot Cheap Aftermarket Display, Camera & Battery Replacements',
        paragraphs: [
          'On iPhones (iOS 15.2 and newer), go to Settings > General > About > Parts & Service History. If the screen, battery, or camera was replaced with non-genuine parts, iOS flags "Unknown Part", and True Tone is often missing from Control Center brightness sliders. Check Settings > Battery > Battery Health & Charging—anything below 80% maximum capacity will require a ₹4,500–₹8,900 battery replacement soon.',
          'On Android phones, drag an app icon across every millimeter of the touchscreen to detect dead touch zones, view a pure white image at 30% brightness to spot OLED burn-in (pink keyboard or Reels icons ghosting), test 0.5x/1x/3x rear and front cameras plus OIS focus, and test loudspeaker, earpiece, microphone, Wi-Fi, Bluetooth, and fast charging with a power bank.',
        ],
      },
      {
        heading: '4. Remove iCloud / Google FRP Locks & Take Signed ID Proof if Box/Bill Missing',
        paragraphs: [
          'Before handing over payment, ask the seller to sign out of their Apple ID (turning off Find My iPhone) or remove all Google accounts on Android, then trigger a complete "Erase All Content and Settings" factory reset and boot past the initial Wi-Fi setup screen using your own SIM. This guarantees you will never hit Activation Lock or Factory Reset Protection (FRP).',
        ],
      },
    ],
    redFlags: [
      'Phone has no original box AND no digital/printed GST invoice (Flipkart/Amazon/Croma/Reliance Digital PDF can always be re-downloaded by a real owner!).',
      'Settings shows "Managed by your organization" or active finance-lock device administrator.',
      'Face ID / Fingerprint reader is "broken after a software update" (almost always caused by third-party display/sensor tampering).',
    ],
    faqs: [
      {
        q: 'What if the seller bought the phone on Amazon or Flipkart and lost the paper bill?',
        a: 'Every genuine Amazon, Flipkart, Croma, Apple Store, or brand-website buyer can download the official GST Tax Invoice PDF with IMEI printed on it straight from their "My Orders" history in 30 seconds. Refusal to show order history is a major red flag.',
      },
      {
        q: 'What is a safe battery health percentage for a used iPhone?',
        a: '85% or higher is ideal for 1–2 years of comfortable daily use; 80%–84% is acceptable only if the price discounts an upcoming battery replacement.',
      },
    ],
  },
  {
    slug: 'safe-job-search-avoid-fake-recruitment-fees-india',
    title: 'Job Seeker Safety Guide in India: How to Verify Genuine Employers & Avoid Registration-Fee Job Scams',
    shortTitle: 'Job Seeker Anti-Scam Guide',
    category: 'Jobs',
    categorySlug: 'jobs',
    icon: '💼',
    readTimeMinutes: 5,
    updatedDate: '2026-12-01',
    excerpt:
      'Protect freshers and job seekers across India from fake HR offer letters, "joining kit / laptop deposit" frauds, and Telegram rating-task scams.',
    seoDescription:
      'Searching for local or remote jobs in India? Learn how to verify MCA company registration, spot fake HR registration-fee scams, and avoid work-from-home task frauds.',
    keyTakeaways: [
      'Genuine employers in India PAY salaries—they never charge job applicants for registration, interview slots, ID cards, uniforms, or laptop security deposits.',
      'Beware of WhatsApp/Telegram "like YouTube videos / Google Maps review" part-time task offers that lure victims into "prepaid task" losses.',
      'Verify corporate email domains, GSTIN / MCA CIN registration, and physical office addresses before attending interviews or sharing sensitive documents.',
      'Never hand over original 10th/12th/Degree certificates or blank signed cheques to any recruiter.',
    ],
    sections: [
      {
        heading: '1. Zero-Tolerance Rule: Never Pay Any Fee to Get a Job',
        paragraphs: [
          'Whether you are applying for a back-office executive role, delivery partner position, IT developer opening, data-entry work, or airport ground-staff vacancy, remember one universal rule: legitimate employers never ask candidates to pay money at any stage of hiring.',
          'Fraudulent placement agencies routinely collect ₹999 to ₹15,000 under creative labels like "HR portal registration fee", "refundable interview security deposit", "medical test & police verification charge", or "company laptop courier insurance". Once paid, the recruiter either stops answering calls or conducts a fake telephonic interview that rejects you on technicalities.',
        ],
      },
      {
        heading: '2. Spot Part-Time "Telegram / WhatsApp Prepaid Task" Work-From-Home Frauds',
        paragraphs: [
          'In recent years, one of the largest cyber frauds in India starts with a part-time work-from-home offer promising ₹2,000–₹5,000 daily for simple tasks like rating hotels on Google Maps, subscribing to YouTube channels, or boosting e-commerce orders. Victims actually receive ₹150–₹450 in their bank account on day one to establish credibility.',
          'On day two, victims are added to a Telegram VIP group filled with fake payout screenshots and told to complete "prepaid merchant tasks"—depositing ₹3,000, then ₹25,000, then ₹1,00,000 to unlock a "frozen task wallet". No legitimate marketing company requires employees to deposit their own money to earn commission.',
        ],
        checklist: [
          'Reject any "data entry" job threatening legal court notices for alleged typing accuracy errors—that is an extortion scam.',
          'Reject any remote task job that asks you to recharge or deposit funds into a task portal.',
        ],
      },
      {
        heading: '3. How to Verify a Genuine Local Employer or Startup',
        paragraphs: [
          'Before attending an interview or accepting an offer letter, spend five minutes verifying the business independently:',
        ],
        checklist: [
          'Look up Private Limited / LLP companies on the Ministry of Corporate Affairs (mca.gov.in) Master Data search, or verify local shop/agency GSTIN on services.gst.gov.in.',
          'Check the sender’s email address: large Indian companies (TCS, Infosys, HDFC, Indigo, Tata, Reliance, Flipkart) never send offer letters from @gmail.com or @outlook.com accounts.',
          'Verify the physical office location on Google Maps Street View / verified reviews and meet strictly at the official workplace during business hours.',
          'Share watermarked copies of Aadhaar/PAN ("For Employment Verification at [Company Name] Only - [Date]") only after receiving an official offer—never hand over original mark sheets.',
        ],
      },
    ],
    redFlags: [
      'Direct offer letter issued on WhatsApp without any real skill interview.',
      'Any request for ₹500–₹10,000 for "uniform, training kit, document verification, or laptop courier".',
      'Data-entry agency threatening "legal breach of contract FIR" unless you pay a cancellation penalty.',
    ],
    faqs: [
      {
        q: 'Can an employer legally keep my original degree certificates as a bond?',
        a: 'No. Retaining original educational certificates to force employee retention has been repeatedly held unlawful by authorities and courts; employers may only verify originals in person and keep self-attested photocopies.',
      },
      {
        q: 'How do I report a fake job ad on NegoBid?',
        a: 'Open the listing and click "Report Ad", mentioning whether the poster asked for money or registration fees. Our Trust & Safety moderators permanently ban fee-charging job accounts.',
      },
    ],
  },
  {
    slug: 'used-bike-two-wheeler-laptop-appliance-buying-guide-india',
    title: 'Smart Buyer Guide for Pre-Owned Bikes, Laptops & Home Appliances in India: Fair Pricing & Inspection Tips',
    shortTitle: 'Bikes, Laptops & Appliances Guide',
    category: 'Electronics',
    categorySlug: 'bikes-scooters',
    icon: '🏍️',
    readTimeMinutes: 6,
    updatedDate: '2026-12-01',
    excerpt:
      'Practical field checklist for inspecting second-hand two-wheelers, Windows/Mac laptops, ACs, refrigerators, and washing machines before closing a local deal.',
    seoDescription:
      'Inspection checklist and fair depreciation guide for buying used bikes, scooters, EV two-wheelers, laptops, air conditioners, and appliances in India.',
    keyTakeaways: [
      'For used bikes & EV scooters: check fork alignment, cold engine sound, battery SoH/warranty on EVs, and Parivahan RC + valid insurance.',
      'For used laptops: run Windows `powercfg /batteryreport` (or macOS Cycle Count), check SSD SMART health, hinges, and all USB-C/HDMI ports.',
      'For used ACs & appliances: test live cooling/compressor amperage BEFORE unmounting—never buy a dismantled split AC untested without warranty.',
      'Use realistic Indian depreciation benchmarks (20%–30% year one, 10%–15% per subsequent year) to negotiate fairly.',
    ],
    sections: [
      {
        heading: '1. Used Motorcycles, Petrol Scooters & EV Two-Wheelers',
        paragraphs: [
          'Two-wheelers are one of the highest-volume peer-to-peer categories in Indian cities. Start by matching the frame/chassis number stamped near the steering neck against the Parivahan mParivahan RC record and verifying zero pending traffic challans. Inspect front telescopic forks for oil leaks or slight bending, which reveals frontal crash history.',
          'If buying an electric scooter (Ather, Ola, TVS iQube, Bajaj Chetak), battery health represents nearly 45% of the scooter’s value: verify the active extended battery warranty transferability in the manufacturer’s app, check real-world full-charge range history, and inspect the portable home charger included in the sale.',
        ],
        checklist: [
          'Cold engine start without white exhaust smoke or timing-chain rattle.',
          'Chain-sprocket teeth wear, disc-pad thickness, and self-start battery voltage.',
          'Original duplicate key, valid PUC, active insurance, and signed Form 29/30.',
        ],
      },
      {
        heading: '2. Pre-Owned Windows Laptops & Apple MacBooks',
        paragraphs: [
          'When testing a used laptop at a cafe or seller’s home, bring a USB pen drive to test every USB-A, USB-C/Thunderbolt, HDMI, and headphone port. On Windows laptops, open Command Prompt and run `powercfg /batteryreport`—compare "Design Capacity" vs "Full Charge Capacity" (75%+ remaining capacity is healthy). On MacBooks, open System Information > Power to confirm Cycle Count (under 400–500 cycles is good) and Condition: Normal—and ensure MDM Remote Management and Activation Lock are absent.',
          'Open Notepad and press every single key on the keyboard, inspect screen hinges for cracking when opening/closing the lid, check display backlight bleed on a dark background, and run a 10-minute YouTube 4K video while plugged into the original wattage charger to ensure thermal fans do not overheat or throttle.',
        ],
      },
      {
        heading: '3. Split/Window ACs, Refrigerators & Washing Machines',
        paragraphs: [
          'Relocating families frequently sell well-maintained appliances at 40%–55% savings over retail, making local classifieds great value—provided you inspect them while still connected and running. For split or window air conditioners, ask the seller to run the AC for 15 minutes before arrival: confirm crisp room cooling, quiet outdoor compressor operation, copper coil condition (avoid heavily corroded condenser fins or patched gas leaks), and factor ₹1,500–₹2,500 into your budget for professional technician uninstallation, transport, and re-installation.',
          'For frost-free refrigerators, ensure the seller turns it on 2 hours prior to your visit so you can feel freezer cooling and check rubber door gaskets with a paper-slip seal test. For front-load and top-load washing machines, run a 5-minute Rinse + Spin cycle to verify water inlet valves, drain pump flow, and quiet drum bearings without violent cabinet vibration.',
        ],
      },
      {
        heading: '4. Fair Second-Hand Price Negotiation Benchmarks in India',
        paragraphs: [
          'Check current new street prices (inclusive of card offers on online sales, not outdated MRP printed on a 3-year-old box) before making an offer. As a fair thumb rule across Indian cities, Mint condition items under 12 months old with valid brand warranty typically trade at 68%–78% of current new price; clean 2-to-3-year-old items trade at 45%–62%; and 4-to-5-year-old appliances or electronics trade at 30%–42% depending on cosmetic wear and service history.',
        ],
      },
    ],
    redFlags: [
      'Split AC already dismantled in a storeroom with seller claiming "just needs ₹300 gas top-up" (leaking evaporator coils cost ₹4,500+ to fix).',
      'Corporate MacBook or ThinkPad showing an enterprise MDM login prompt after Wi-Fi connection.',
      'Two-wheeler with tampered odometer cable or missing hypothecation NOC after loan closure.',
    ],
    faqs: [
      {
        q: 'Does brand warranty transfer to a second buyer on electronics and appliances in India?',
        a: 'Most smartphone, laptop, TV, and compressor warranties in India are honored against the original GST Tax Invoice and serial number regardless of buyer name—so always collect the original PDF or printed GST bill.',
      },
      {
        q: 'Should I buy an inverter split AC or fixed-speed used AC?',
        a: 'Used 3-Star or 5-Star Inverter ACs save significant electricity for daily bedroom use, but always test them live first because inverter outdoor PCB boards are costlier to repair than non-inverter relays if damaged by voltage spikes.',
      },
    ],
  },
]

export function getBuyerGuideBySlug(slug: string): BuyerGuideArticle | undefined {
  return BUYER_GUIDES.find(g => g.slug === slug) || LEGACY_GUIDES_ARCHIVE.find(g => g.slug === slug)
}
