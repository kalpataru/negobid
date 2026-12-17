import bcrypt from 'bcryptjs'
import prisma from '@/lib/prisma'

const SEED_MARKER_KEY = 'demo_marketplace_seeded_v2'

let seedVerifiedInMemory = false
let seedPromiseInFlight: Promise<void> | null = null

interface DemoSellerDef {
  email: string
  username: string
  name: string
  companyName: string
  businessType: string
  gstin: string
  phone: string
}

const DEMO_SELLERS: DemoSellerDef[] = [
  {
    email: 'sales.apexpack@demo.negobid.com',
    username: 'apex-corrugation-pune',
    name: 'Rajesh Kulkarni',
    companyName: 'Apex Corrugation & Print Pvt. Ltd.',
    businessType: 'MANUFACTURER',
    gstin: '27AABCA8412K1Z5',
    phone: '+919822014501',
  },
  {
    email: 'quotes.vardhmancnc@demo.negobid.com',
    username: 'vardhman-precision-cnc',
    name: 'Senthil Murugan',
    companyName: 'Vardhman Precision CNC Works',
    businessType: 'MANUFACTURER',
    gstin: '33AACCV5921M1Z2',
    phone: '+919843019822',
  },
  {
    email: 'exports.knitcraft@demo.negobid.com',
    username: 'tirupur-knitcraft-exports',
    name: 'Karthik Subramanian',
    companyName: 'Tirupur KnitCraft Exports',
    businessType: 'EXPORTER',
    gstin: '33AADCT4180L1Z8',
    phone: '+919894022310',
  },
  {
    email: 'desk.kalingasteel@demo.negobid.com',
    username: 'kalinga-steel-tubes',
    name: 'Subrat Mohanty',
    companyName: 'Kalinga Industrial Steel & Tubes',
    businessType: 'DISTRIBUTOR',
    gstin: '21AABCK7390P1Z4',
    phone: '+919437018845',
  },
  {
    email: 'epc.suryagrid@demo.negobid.com',
    username: 'suryagrid-clean-energy',
    name: 'Chirag Patel',
    companyName: 'SuryaGrid Clean Energy Systems',
    businessType: 'WHOLESALER',
    gstin: '24AADCS9104H1Z9',
    phone: '+919825033190',
  },
  {
    email: 'hello.nexaflow@demo.negobid.com',
    username: 'nexaflow-enterprise-it',
    name: 'Ananya Rao',
    companyName: 'NexaFlow Enterprise Software LLP',
    businessType: 'SERVICE_PROVIDER',
    gstin: '29AAFCN3821Q1Z3',
    phone: '+919880145209',
  },
]

const DEMO_BUYERS = [
  {
    email: 'procurement.freshcart@demo.negobid.com',
    username: 'freshcart-consumer-foods',
    name: 'Vikram Deshmukh',
    companyName: 'FreshCart Consumer Foods Pvt. Ltd.',
    businessType: 'WHOLESALER',
    gstin: '27AADCF6721B1Z1',
  },
  {
    email: 'sourcing.metrobuild@demo.negobid.com',
    username: 'metrobuild-infra-projects',
    name: 'Prashanth Reddy',
    companyName: 'MetroBuild Infra & Hospitality',
    businessType: 'SERVICE_PROVIDER',
    gstin: '36AABCM9042E1Z7',
  },
]

async function runSeedOnce(): Promise<void> {
  try {
    const existingMarker = await prisma.systemSetting.findUnique({
      where: { key: SEED_MARKER_KEY },
      select: { value: true },
    })

    if (existingMarker?.value) {
      seedVerifiedInMemory = true
      return
    }

    const activeCount = await prisma.ad.count({
      where: { status: 'ACTIVE', deletedAt: null },
    })

    if (activeCount >= 6) {
      await prisma.systemSetting
        .upsert({
          where: { key: SEED_MARKER_KEY },
          update: { value: new Date().toISOString() },
          create: { key: SEED_MARKER_KEY, value: new Date().toISOString() },
        })
        .catch(() => {})
      seedVerifiedInMemory = true
      return
    }

    const demoPasswordHash = await bcrypt.hash('Demo@NegoBid2026!', 10)

    const sellerUsers: Record<string, { id: string; def: DemoSellerDef }> = {}
    for (const s of DEMO_SELLERS) {
      const user = await prisma.user.upsert({
        where: { email: s.email },
        update: {
          companyName: s.companyName,
          businessType: s.businessType,
          gstin: s.gstin,
          gstVerified: true,
          emailVerified: true,
        },
        create: {
          email: s.email,
          username: s.username,
          name: s.name.charAt(0).toUpperCase() + s.name.slice(1),
          password: demoPasswordHash,
          phone: s.phone,
          showPhonePublicly: true,
          emailVerified: true,
          role: 'PREMIUM',
          companyName: s.companyName,
          gstin: s.gstin,
          gstVerified: true,
          businessRole: 'BOTH',
          businessType: s.businessType,
          bidCredits: 120,
        },
        select: { id: true },
      })
      sellerUsers[s.username] = { id: user.id, def: s }
    }

    const buyerUsers: { id: string; companyName: string }[] = []
    for (const b of DEMO_BUYERS) {
      const user = await prisma.user.upsert({
        where: { email: b.email },
        update: { emailVerified: true },
        create: {
          email: b.email,
          username: b.username,
          name: b.name,
          password: demoPasswordHash,
          emailVerified: true,
          role: 'USER',
          companyName: b.companyName,
          gstin: b.gstin,
          gstVerified: true,
          businessRole: 'BUYER',
          businessType: b.businessType,
          bidCredits: 25,
        },
        select: { id: true, companyName: true },
      })
      buyerUsers.push({ id: user.id, companyName: user.companyName || b.companyName })
    }

    // 1. Seed 8 Verified Seller Product & Business Offerings
    const sellerListings = [
      {
        slug: 'custom-5-ply-printed-corrugated-shipping-boxes-pune',
        sellerKey: 'apex-corrugation-pune',
        title: 'Custom 5-Ply & 7-Ply Printed Corrugated Shipping Cartons (BF 22–28)',
        category: 'Packaging, Printing & Branding',
        price: 28,
        moq: 1000,
        moqUnit: 'Boxes',
        leadTimeDays: 6,
        supplyCapacity: '1,50,000 Boxes / Month',
        serviceCoverage: 'PAN_INDIA',
        allowSampleRequest: true,
        isFeatured: true,
        state: 'Maharashtra',
        city: 'Pune',
        location: 'Chakan MIDC, Pune, Maharashtra',
        image: '/images/demo/v2-corrugated-boxes.svg',
        description:
          'Direct factory supply of high-compression 5-ply and 7-ply virgin kraft corrugated master cartons and die-cut e-commerce mailer boxes.\n\n• Paper GSM: 150–220 GSM Virgin Kraft top liner (Burst Factor 22 to 28)\n• Printing: Up to 4-color Flexo or Multicolor Offset Laminated branding\n• Testing: Compression, moisture & cobb-value lab report included with every batch\n• Custom sizing & physical die-cut sample dispatched within 48 hours.',
      },
      {
        slug: 'food-grade-stand-up-zip-lock-laminated-pouches-pune',
        sellerKey: 'apex-corrugation-pune',
        title: 'Stand-Up Zip-Lock Barrier Pouches — Matte BOPP / MET-PET Food Grade',
        category: 'Packaging, Printing & Branding',
        price: 4.6,
        moq: 5000,
        moqUnit: 'Pieces',
        leadTimeDays: 10,
        supplyCapacity: '5,00,000 Pouches / Month',
        serviceCoverage: 'GLOBAL_EXPORT',
        allowSampleRequest: true,
        isFeatured: false,
        state: 'Maharashtra',
        city: 'Pune',
        location: 'Bhosari Industrial Area, Pune, Maharashtra',
        image: '/images/demo/v2-food-pouch-packaging.svg',
        description:
          '3-layer laminated stand-up zipper pouches engineered for specialty coffee, dry fruits, spices, snacks, and nutraceutical powders.\n\n• Structure: Matte BOPP / MET-PET or Aluminum Foil / Food-Grade PE\n• Features: Heavy-duty resealable zip lock, tear notch, optional one-way degassing valve\n• Certifications: FSSAI food-contact compliant inks & solvent-less lamination.',
      },
      {
        slug: 'precision-cnc-turned-brass-ss304-industrial-components-coimbatore',
        sellerKey: 'vardhman-precision-cnc',
        title: 'Precision CNC Turned & 5-Axis Milled SS304, Brass & Aluminum Parts',
        category: 'Industrial, Machinery & Raw Materials',
        price: 145,
        moq: 250,
        moqUnit: 'Pieces',
        leadTimeDays: 12,
        supplyCapacity: '40,000 Components / Month',
        serviceCoverage: 'GLOBAL_EXPORT',
        allowSampleRequest: true,
        isFeatured: true,
        state: 'Tamil Nadu',
        city: 'Coimbatore',
        location: 'SIDCO Industrial Estate, Coimbatore, Tamil Nadu',
        image: '/images/demo/v2-cnc-machined-parts.svg',
        description:
          'ISO 9001:2015 certified CNC turning and VMC milling job-work and OEM component manufacturing as per CAD / STEP / PDF drawings.\n\n• Materials: SS 304, SS 316L, EN8, Brass CuZn39Pb3, Aluminum 6061-T6\n• Tolerance: ±0.01 mm repeatable accuracy with CMM inspection report\n• Surface Finish: Anodizing, nickel/zinc plating, passivation & ultrasonic cleaning.',
      },
      {
        slug: '220-gsm-combed-cotton-corporate-polo-tshirts-tirupur',
        sellerKey: 'tirupur-knitcraft-exports',
        title: '220 GSM Combed Cotton Pique Corporate Polo T-Shirts with Logo Embroidery',
        category: 'Wholesale, Apparel & FMCG',
        price: 235,
        moq: 200,
        moqUnit: 'Pieces',
        leadTimeDays: 8,
        supplyCapacity: '60,000 Garments / Month',
        serviceCoverage: 'GLOBAL_EXPORT',
        allowSampleRequest: true,
        isFeatured: true,
        state: 'Tamil Nadu',
        city: 'Tirupur',
        location: 'Avinashi Road Export Zone, Tirupur, Tamil Nadu',
        image: '/images/demo/v2-corporate-polo-apparel.svg',
        description:
          'Export-grade bio-washed 100% combed compact cotton pique polo shirts manufactured for corporate uniforms, retail private labels, and institutional teams.\n\n• Fabric: 220–240 GSM Honeycomb Pique, pre-shrunk & color-fast (Azo-free dyes)\n• Branding: High-density Tajima multi-head embroidery or plastisol/HD screen print\n• Sizes: XS to 4XL individually poly-packed with custom neck labels.',
      },
      {
        slug: 'ss-304-316l-seamless-industrial-pipes-tubes-bhubaneswar',
        sellerKey: 'kalinga-steel-tubes',
        title: 'ASTM A312 SS 304 & SS 316L Seamless Industrial Pipes, Tubes & Flanges',
        category: 'Construction Materials & Tools',
        price: 290,
        moq: 500,
        moqUnit: 'Kg',
        leadTimeDays: 5,
        supplyCapacity: '120 Metric Tons / Month',
        serviceCoverage: 'PAN_INDIA',
        allowSampleRequest: false,
        isFeatured: false,
        state: 'Odisha',
        city: 'Bhubaneswar',
        location: 'Mancheswar Industrial Estate, Bhubaneswar, Odisha',
        image: '/images/demo/v2-stainless-steel-pipes.svg',
        description:
          'Ready-stock distributor of ASTM A312 / A213 stainless steel seamless and ERW pipes, dairy-grade tubes, weld-neck flanges, and elbow fittings.\n\n• Sizes: 1/2 inch NB to 12 inch NB (Schedule 10S, 40S, 80S)\n• Documentation: Original Mill Test Certificate (MTC EN 10204 3.1) & PMI test pass\n• Dispatch: Immediate trailer/LTL loading across Eastern, Central & Southern India.',
      },
      {
        slug: 'commercial-ss304-hotel-cloud-kitchen-equipment-bhubaneswar',
        sellerKey: 'kalinga-steel-tubes',
        title: 'Heavy-Duty SS 304 Commercial Kitchen Burners, Worktables & Cold Units',
        category: 'Commercial Equipment',
        price: 38500,
        moq: 1,
        moqUnit: 'Units',
        leadTimeDays: 10,
        supplyCapacity: '85 Setups / Month',
        serviceCoverage: 'PAN_INDIA',
        allowSampleRequest: false,
        isFeatured: false,
        state: 'Odisha',
        city: 'Bhubaneswar',
        location: 'Mancheswar Industrial Estate, Bhubaneswar, Odisha',
        image: '/images/demo/v2-commercial-kitchen-unit.svg',
        description:
          'Turnkey fabrication of heavy-gauge 16 SWG food-grade SS 304 commercial kitchen equipment for hotels, industrial canteens, hospitals, and cloud kitchens.\n\n• Range: 3-burner & Chinese ranges, under-counter chillers, exhaust hoods, Bain Marie & prep tables\n• Warranty: 18-month compressor & fabrication warranty with CAD layout support.',
      },
      {
        slug: 'commercial-bifacial-550wp-solar-panel-hybrid-inverter-kit-ahmedabad',
        sellerKey: 'suryagrid-clean-energy',
        title: 'Commercial 550Wp Mono-PERC Bifacial Solar Modules & 3-Phase Inverter Kit',
        category: 'Solar & Energy Equipment',
        price: 36500,
        moq: 10,
        moqUnit: 'Units',
        leadTimeDays: 7,
        supplyCapacity: '2.5 MW / Month',
        serviceCoverage: 'PAN_INDIA',
        allowSampleRequest: false,
        isFeatured: true,
        state: 'Gujarat',
        city: 'Ahmedabad',
        location: 'Sanand GIDC, Ahmedabad, Gujarat',
        image: '/images/demo/v2-solar-hybrid-system.svg',
        description:
          'ALMM & BIS certified N-Type TOPCon / Mono-PERC 550Wp–580Wp bifacial solar PV modules supplied in pallet quantities or complete factory rooftop BoM kits.\n\n• Efficiency: 21.6%+ module efficiency with 12-year product & 27-year linear power warranty\n• Includes optional 3-phase MPPT string/hybrid inverters, hot-dip GI structure & DCDB/ACDB.',
      },
      {
        slug: 'custom-b2b-erp-dealer-ordering-portal-app-development-bengaluru',
        sellerKey: 'nexaflow-enterprise-it',
        title: 'Custom B2B Dealer Ordering App, GST Inventory ERP & Workflow Software',
        category: 'B2B Services, IT & Agencies',
        price: 145000,
        moq: 1,
        moqUnit: 'Projects',
        leadTimeDays: 21,
        supplyCapacity: '6 Enterprise Projects / Quarter',
        serviceCoverage: 'GLOBAL_EXPORT',
        allowSampleRequest: true,
        isFeatured: false,
        state: 'Karnataka',
        city: 'Bengaluru',
        location: 'HSR Layout Sector 2, Bengaluru, Karnataka',
        image: '/images/demo/v2-erp-software-agency.svg',
        description:
          'Dedicated product engineering team building distributor order-booking mobile apps (iOS/Android), multi-warehouse GST billing portals, and Tally/SAP API integrations.\n\n• Stack: Next.js, Node.js, PostgreSQL, React Native / Expo & AWS/Hostinger cloud deployment\n• Engagement: Milestone-linked fixed quote with full source-code handover and 90-day warranty.',
      },
    ]

    for (const item of sellerListings) {
      const seller = sellerUsers[item.sellerKey]
      if (!seller) continue

      await prisma.ad.upsert({
        where: { slug: item.slug },
        update: { status: 'ACTIVE', deletedAt: null, images: JSON.stringify([item.image]) },
        create: {
          slug: item.slug,
          listingType: 'SELLER_BUSINESS',
          title: item.title,
          description: item.description,
          price: item.price,
          currencyCode: 'INR',
          countryCode: 'IN',
          companyName: seller.def.companyName,
          businessType: seller.def.businessType,
          gstin: seller.def.gstin,
          moq: item.moq,
          moqUnit: item.moqUnit,
          leadTimeDays: item.leadTimeDays,
          supplyCapacity: item.supplyCapacity,
          serviceCoverage: item.serviceCoverage,
          allowNegotiation: true,
          allowSampleRequest: item.allowSampleRequest,
          category: item.category,
          state: item.state,
          city: item.city,
          location: item.location,
          images: JSON.stringify([item.image]),
          status: 'ACTIVE',
          isFeatured: item.isFeatured,
          views: 42 + Math.floor(Math.random() * 90),
          userId: seller.id,
        },
      })
    }

    // 2. Seed 6 Active Buyer Requirement (RFQ) Posts + Competing Supplier Bids
    const rfqDefinitions = [
      {
        slug: 'rfq-25000-printed-5ply-corrugated-master-cartons-mumbai',
        buyerIdx: 0,
        title: 'RFQ: 25,000 Custom 5-Ply Printed Corrugated Master Cartons for FMCG Dispatch',
        category: 'Packaging, Printing & Branding',
        quantity: 25000,
        unit: 'Boxes',
        budgetMin: 24,
        budgetMax: 30,
        price: 30,
        deliveryTimeline: 'Within 15 Days',
        state: 'Maharashtra',
        city: 'Mumbai',
        location: 'Bhiwandi Logistics Park, Mumbai, Maharashtra',
        image: '/images/demo/v2-corrugated-boxes.svg',
        description:
          'Looking for GST-registered corrugated box manufacturers for recurring monthly supply of 25,000 master cartons (450 × 320 × 280 mm, 5-Ply Virgin Kraft, BF 24+, 2-color flexo branding).\n\n• Delivery destination: Bhiwandi warehouse, Mumbai\n• Quote per-box landed rate + GST, burst strength test certificate & pre-production sample timeline.',
        bids: [
          {
            sellerKey: 'apex-corrugation-pune',
            unitPrice: 26.5,
            deliveryDays: 7,
            moq: 5000,
            paymentTerms: '30% Advance, 70% Before Dispatch',
            sampleAvailable: true,
            proposalNote:
              'We manufacture 24 BF virgin kraft 5-ply cartons at our Chakan Pune plant (3 hrs from Bhiwandi). Rate ₹26.50/box inclusive of 2-color flexo print & Bhiwandi freight. Sample ready in 48 hrs.',
          },
          {
            sellerKey: 'kalinga-steel-tubes',
            unitPrice: 28.0,
            deliveryDays: 11,
            moq: 10000,
            paymentTerms: '50% Advance, 50% On Completion',
            sampleAvailable: true,
            proposalNote:
              'Can supply heavy-duty moisture-resistant 5-ply export cartons with lab burst certificate. Full 25,000 lot dispatched in single container truck.',
          },
        ],
      },
      {
        slug: 'rfq-4000-cnc-machined-ss304-flange-bushings-hyderabad',
        buyerIdx: 1,
        title: 'RFQ: 4,000 Precision CNC Turned SS 304 Flange Bushings (±0.02 mm Tolerance)',
        category: 'Industrial, Machinery & Raw Materials',
        quantity: 4000,
        unit: 'Pieces',
        budgetMin: 115,
        budgetMax: 150,
        price: 150,
        deliveryTimeline: '15–30 Days',
        state: 'Telangana',
        city: 'Hyderabad',
        location: 'Balanagar Industrial Area, Hyderabad, Telangana',
        image: '/images/demo/v2-cnc-machined-parts.svg',
        description:
          'Sourcing ISO-certified CNC turning shop for 4,000 pieces of SS 304 machined flange bushings (OD 38 mm × ID 22 mm × Length 45 mm, Ra 1.6 finish).\n\n• 10-piece pilot sample batch required for QC sign-off prior to mass production\n• Include raw material MTC 3.1 & dimensional inspection report.',
        bids: [
          {
            sellerKey: 'vardhman-precision-cnc',
            unitPrice: 128,
            deliveryDays: 14,
            moq: 1000,
            paymentTerms: '30% Advance, 70% Before Dispatch',
            sampleAvailable: true,
            proposalNote:
              'ISO 9001 CNC turning facility in Coimbatore with citizen sliding-head & Mazak lathes. ₹128/pc with Jindal/Viraj SS304 MTC & CMM report. 10 pilot samples in 4 days.',
          },
          {
            sellerKey: 'kalinga-steel-tubes',
            unitPrice: 139,
            deliveryDays: 16,
            moq: 2000,
            paymentTerms: '50% Advance, 50% On Completion',
            sampleAvailable: true,
            proposalNote:
              'Quoted ₹139/pc ex-works with ultrasonic cleaning, passivation, and VCI anti-rust packing.',
          },
        ],
      },
      {
        slug: 'rfq-1500-embroidered-corporate-polo-uniforms-bengaluru',
        buyerIdx: 0,
        title: 'RFQ: 1,500 Custom Embroidered 220 GSM Cotton Polo T-Shirts for Field Team',
        category: 'Wholesale, Apparel & FMCG',
        quantity: 1500,
        unit: 'Pieces',
        budgetMin: 200,
        budgetMax: 245,
        price: 245,
        deliveryTimeline: 'Within 15 Days',
        state: 'Karnataka',
        city: 'Bengaluru',
        location: 'Whitefield, Bengaluru, Karnataka',
        image: '/images/demo/v2-corporate-polo-apparel.svg',
        description:
          'Need 1,500 navy-blue corporate polo t-shirts in 220+ GSM bio-washed combed cotton with front chest embroidery (65 mm logo) and saffron tipping on collar/cuffs.\n\n• Size ratio across S, M, L, XL, 2XL\n• Pre-production size-set sample required before bulk cutting.',
        bids: [
          {
            sellerKey: 'tirupur-knitcraft-exports',
            unitPrice: 218,
            deliveryDays: 10,
            moq: 300,
            paymentTerms: '30% Advance, 70% Before Dispatch',
            sampleAvailable: true,
            proposalNote:
              'Direct Tirupur mill-knitted 230 GSM compact combed cotton pique with reactive dyeing & Tajima chest embroidery at ₹218/pc delivered to Bengaluru.',
          },
        ],
      },
      {
        slug: 'rfq-40000-stand-up-ziplock-coffee-pouches-250g-mumbai',
        buyerIdx: 0,
        title: 'RFQ: 40,000 Matte Black Stand-Up Zip-Lock Pouches (250g) with One-Way Valve',
        category: 'Packaging, Printing & Branding',
        quantity: 40000,
        unit: 'Pieces',
        budgetMin: 4.2,
        budgetMax: 5.5,
        price: 5.5,
        deliveryTimeline: '15–30 Days',
        state: 'Maharashtra',
        city: 'Mumbai',
        location: 'Andheri East, Mumbai, Maharashtra',
        image: '/images/demo/v2-food-pouch-packaging.svg',
        description:
          'Procuring 40,000 custom-printed 250g stand-up barrier pouches (Matte BOPP 18µ + Aluminum Foil 9µ + Food-Grade LDPE 80µ) with heavy-duty zipper and aroma valve.\n\n• Please specify cylinder charges separately and quote per-pouch rate.',
        bids: [
          {
            sellerKey: 'apex-corrugation-pune',
            unitPrice: 4.45,
            deliveryDays: 14,
            moq: 10000,
            paymentTerms: '50% Advance, 50% On Completion',
            sampleAvailable: true,
            proposalNote:
              '₹4.45/pouch including imported Swiss degassing valve & solvent-less food-grade lamination. Sample pack of existing 250g foil pouches can be couriered today.',
          },
        ],
      },
      {
        slug: 'rfq-30kw-industrial-rooftop-bifacial-solar-epc-hyderabad',
        buyerIdx: 1,
        title: 'RFQ: 30kW On-Grid Rooftop Bifacial Solar Plant for Cold-Storage Facility',
        category: 'Solar & Energy Equipment',
        quantity: 30,
        unit: 'Units',
        budgetMin: 34000,
        budgetMax: 41000,
        price: 41000,
        deliveryTimeline: '15–30 Days',
        state: 'Telangana',
        city: 'Hyderabad',
        location: 'Medchal Industrial Corridor, Hyderabad, Telangana',
        image: '/images/demo/v2-solar-hybrid-system.svg',
        description:
          'Inviting turnkey supply & installation quotes (per kW rate) for a 30kW 3-phase on-grid rooftop solar plant on PEB metal sheet roof.\n\n• Requirement: Tier-1 ALMM 550Wp+ bifacial modules, 30kW string inverter, anodized rail structure, earthing & net-metering documentation.',
        bids: [
          {
            sellerKey: 'suryagrid-clean-energy',
            unitPrice: 35800,
            deliveryDays: 15,
            moq: 10,
            paymentTerms: 'Milestone-Based Payment',
            sampleAvailable: false,
            proposalNote:
              '₹35,800/kW complete BoM (555Wp TOPCon bifacial modules + 30kW 3-phase inverter + rail mounting + DC/AC cables & protections) delivered to Medchal site.',
          },
        ],
      },
      {
        slug: 'rfq-b2b-distributor-ordering-app-tally-sync-delhi',
        buyerIdx: 1,
        title: 'RFQ: B2B Dealer Order-Booking Mobile App (Android/iOS) with Tally Prime Sync',
        category: 'B2B Services, IT & Agencies',
        quantity: 1,
        unit: 'Projects',
        budgetMin: 120000,
        budgetMax: 180000,
        price: 180000,
        deliveryTimeline: 'Flexible Timeline',
        state: 'Delhi',
        city: 'New Delhi',
        location: 'Okhla Phase III, New Delhi, Delhi',
        image: '/images/demo/v2-erp-software-agency.svg',
        description:
          'Seeking an experienced software agency to deliver a branded dealer order-booking app for 350+ regional distributors with SKU slab pricing, credit-limit checks, scheme discounts, and two-way Tally Prime voucher sync.',
        bids: [
          {
            sellerKey: 'nexaflow-enterprise-it',
            unitPrice: 148000,
            deliveryDays: 28,
            moq: 1,
            paymentTerms: 'Milestone-Based Payment',
            sampleAvailable: true,
            proposalNote:
              'We have deployed 9 Tally-integrated distributor portals. Fixed ₹1.48L quote covering Android + iOS apps, web admin panel, Tally connector & 90 days post-launch SLA. Live demo ready.',
          },
        ],
      },
    ]

    for (const rfq of rfqDefinitions) {
      const buyer = buyerUsers[rfq.buyerIdx] || buyerUsers[0]
      if (!buyer) continue

      const deadlineDate = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000)

      const createdAd = await prisma.ad.upsert({
        where: { slug: rfq.slug },
        update: {
          status: 'ACTIVE',
          deletedAt: null,
          bidCount: rfq.bids.length,
          images: JSON.stringify([rfq.image]),
        },
        create: {
          slug: rfq.slug,
          listingType: 'BUYER_REQUIREMENT',
          title: rfq.title,
          description: rfq.description,
          price: rfq.price,
          budgetMin: rfq.budgetMin,
          budgetMax: rfq.budgetMax,
          quantity: rfq.quantity,
          unit: rfq.unit,
          deadline: deadlineDate,
          deliveryTimeline: rfq.deliveryTimeline,
          rfqPrivacyMode: 'MASKED',
          requireGstSeller: true,
          bidCount: rfq.bids.length,
          companyName: buyer.companyName,
          currencyCode: 'INR',
          countryCode: 'IN',
          category: rfq.category,
          state: rfq.state,
          city: rfq.city,
          location: rfq.location,
          images: JSON.stringify([rfq.image]),
          status: 'ACTIVE',
          isFeatured: true,
          views: 55 + Math.floor(Math.random() * 110),
          userId: buyer.id,
        },
        select: { id: true },
      })

      for (const b of rfq.bids) {
        const seller = sellerUsers[b.sellerKey]
        if (!seller) continue

        await prisma.bid.upsert({
          where: {
            adId_sellerId: {
              adId: createdAd.id,
              sellerId: seller.id,
            },
          },
          update: {},
          create: {
            adId: createdAd.id,
            sellerId: seller.id,
            unitPrice: b.unitPrice,
            totalPrice: Number((b.unitPrice * rfq.quantity).toFixed(2)),
            currencyCode: 'INR',
            moq: b.moq,
            deliveryDays: b.deliveryDays,
            gstIncluded: false,
            gstPercent: 18,
            paymentTerms: b.paymentTerms,
            sampleAvailable: b.sampleAvailable,
            proposalNote: b.proposalNote,
            status: 'SUBMITTED',
          },
        })
      }
    }

    await prisma.systemSetting.upsert({
      where: { key: SEED_MARKER_KEY },
      update: { value: new Date().toISOString() },
      create: { key: SEED_MARKER_KEY, value: new Date().toISOString() },
    })

    seedVerifiedInMemory = true
  } catch (err) {
    // Non-blocking when DB is unreachable during static build
    console.warn('[DemoMarketplaceSeed] Skipped or deferred:', (err as Error)?.message || err)
  }
}

export const STATIC_FALLBACK_ADS = [
  {
    id: 'demo-rfq-1',
    slug: 'rfq-25000-printed-5ply-corrugated-master-cartons-mumbai',
    listingType: 'BUYER_REQUIREMENT',
    title: 'RFQ: 25,000 Custom 5-Ply Printed Corrugated Master Cartons for FMCG Dispatch',
    description: 'Recurring monthly supply of 25,000 master cartons (450 × 320 × 280 mm, 5-Ply Virgin Kraft, BF 24+, 2-color flexo branding) delivered to Bhiwandi, Mumbai.',
    price: 30,
    budgetMin: 24,
    budgetMax: 30,
    quantity: 25000,
    unit: 'Boxes',
    deliveryTimeline: 'Within 15 Days',
    rfqPrivacyMode: 'MASKED',
    bidCount: 2,
    currencyCode: 'INR',
    countryCode: 'IN',
    companyName: 'FreshCart Consumer Foods Pvt. Ltd.',
    category: 'Packaging, Printing & Branding',
    state: 'Maharashtra',
    city: 'Mumbai',
    location: 'Bhiwandi, Mumbai',
    images: JSON.stringify(['/images/demo/v2-corrugated-boxes.svg']),
    isFeatured: true,
    views: 94,
    createdAt: new Date().toISOString(),
    user: { id: 'demo-buyer-1', name: 'Vikram Deshmukh', role: 'USER', companyName: 'FreshCart Consumer Foods Pvt. Ltd.', gstVerified: true },
  },
  {
    id: 'demo-rfq-2',
    slug: 'rfq-4000-cnc-machined-ss304-flange-bushings-hyderabad',
    listingType: 'BUYER_REQUIREMENT',
    title: 'RFQ: 4,000 Precision CNC Turned SS 304 Flange Bushings (±0.02 mm Tolerance)',
    description: 'ISO-certified CNC turning shop required for 4,000 SS 304 machined flange bushings with 10-piece pilot QC batch and MTC 3.1 report.',
    price: 150,
    budgetMin: 115,
    budgetMax: 150,
    quantity: 4000,
    unit: 'Pieces',
    deliveryTimeline: '15–30 Days',
    rfqPrivacyMode: 'MASKED',
    bidCount: 2,
    currencyCode: 'INR',
    countryCode: 'IN',
    companyName: 'MetroBuild Infra & Hospitality',
    category: 'Industrial, Machinery & Raw Materials',
    state: 'Telangana',
    city: 'Hyderabad',
    location: 'Balanagar, Hyderabad',
    images: JSON.stringify(['/images/demo/v2-cnc-machined-parts.svg']),
    isFeatured: true,
    views: 81,
    createdAt: new Date().toISOString(),
    user: { id: 'demo-buyer-2', name: 'Prashanth Reddy', role: 'USER', companyName: 'MetroBuild Infra & Hospitality', gstVerified: true },
  },
  {
    id: 'demo-rfq-3',
    slug: 'rfq-1500-embroidered-corporate-polo-uniforms-bengaluru',
    listingType: 'BUYER_REQUIREMENT',
    title: 'RFQ: 1,500 Custom Embroidered 220 GSM Cotton Polo T-Shirts for Field Team',
    description: 'Navy-blue 220+ GSM bio-washed combed cotton polo t-shirts with chest logo embroidery across S–2XL delivered to Whitefield, Bengaluru.',
    price: 245,
    budgetMin: 200,
    budgetMax: 245,
    quantity: 1500,
    unit: 'Pieces',
    deliveryTimeline: 'Within 15 Days',
    rfqPrivacyMode: 'MASKED',
    bidCount: 1,
    currencyCode: 'INR',
    countryCode: 'IN',
    companyName: 'FreshCart Consumer Foods Pvt. Ltd.',
    category: 'Wholesale, Apparel & FMCG',
    state: 'Karnataka',
    city: 'Bengaluru',
    location: 'Whitefield, Bengaluru',
    images: JSON.stringify(['/images/demo/v2-corporate-polo-apparel.svg']),
    isFeatured: true,
    views: 68,
    createdAt: new Date().toISOString(),
    user: { id: 'demo-buyer-1', name: 'Vikram Deshmukh', role: 'USER', companyName: 'FreshCart Consumer Foods Pvt. Ltd.', gstVerified: true },
  },
  {
    id: 'demo-rfq-4',
    slug: 'rfq-30kw-industrial-rooftop-bifacial-solar-epc-hyderabad',
    listingType: 'BUYER_REQUIREMENT',
    title: 'RFQ: 30kW On-Grid Rooftop Bifacial Solar Plant for Cold-Storage Facility',
    description: 'Turnkey supply & installation quotes for 30kW 3-phase rooftop solar plant with ALMM 550Wp+ bifacial modules and string inverter.',
    price: 41000,
    budgetMin: 34000,
    budgetMax: 41000,
    quantity: 30,
    unit: 'Units',
    deliveryTimeline: '15–30 Days',
    rfqPrivacyMode: 'MASKED',
    bidCount: 1,
    currencyCode: 'INR',
    countryCode: 'IN',
    companyName: 'MetroBuild Infra & Hospitality',
    category: 'Solar & Energy Equipment',
    state: 'Telangana',
    city: 'Hyderabad',
    location: 'Medchal, Hyderabad',
    images: JSON.stringify(['/images/demo/v2-solar-hybrid-system.svg']),
    isFeatured: true,
    views: 74,
    createdAt: new Date().toISOString(),
    user: { id: 'demo-buyer-2', name: 'Prashanth Reddy', role: 'USER', companyName: 'MetroBuild Infra & Hospitality', gstVerified: true },
  },
  {
    id: 'demo-seller-1',
    slug: 'custom-5-ply-printed-corrugated-shipping-boxes-pune',
    listingType: 'SELLER_BUSINESS',
    title: 'Custom 5-Ply & 7-Ply Printed Corrugated Shipping Cartons (BF 22–28)',
    description: 'Direct factory supply of high-compression 5-ply and 7-ply virgin kraft corrugated master cartons with flexo & offset branding.',
    price: 28,
    moq: 1000,
    moqUnit: 'Boxes',
    serviceCoverage: 'PAN_INDIA',
    companyName: 'Apex Corrugation & Print Pvt. Ltd.',
    businessType: 'MANUFACTURER',
    gstin: '27AABCA8412K1Z5',
    currencyCode: 'INR',
    countryCode: 'IN',
    category: 'Packaging, Printing & Branding',
    state: 'Maharashtra',
    city: 'Pune',
    location: 'Chakan MIDC, Pune',
    images: JSON.stringify(['/images/demo/v2-corrugated-boxes.svg']),
    isFeatured: true,
    views: 112,
    createdAt: new Date().toISOString(),
    user: { id: 'demo-s-1', name: 'Rajesh Kulkarni', role: 'PREMIUM', companyName: 'Apex Corrugation & Print Pvt. Ltd.', gstVerified: true },
  },
  {
    id: 'demo-seller-2',
    slug: 'precision-cnc-turned-brass-ss304-industrial-components-coimbatore',
    listingType: 'SELLER_BUSINESS',
    title: 'Precision CNC Turned & 5-Axis Milled SS304, Brass & Aluminum Parts',
    description: 'ISO 9001:2015 certified CNC turning and VMC milling job-work and OEM component manufacturing with ±0.01 mm accuracy.',
    price: 145,
    moq: 250,
    moqUnit: 'Pieces',
    serviceCoverage: 'GLOBAL_EXPORT',
    companyName: 'Vardhman Precision CNC Works',
    businessType: 'MANUFACTURER',
    gstin: '33AACCV5921M1Z2',
    currencyCode: 'INR',
    countryCode: 'IN',
    category: 'Industrial, Machinery & Raw Materials',
    state: 'Tamil Nadu',
    city: 'Coimbatore',
    location: 'SIDCO Estate, Coimbatore',
    images: JSON.stringify(['/images/demo/v2-cnc-machined-parts.svg']),
    isFeatured: true,
    views: 98,
    createdAt: new Date().toISOString(),
    user: { id: 'demo-s-2', name: 'Senthil Murugan', role: 'PREMIUM', companyName: 'Vardhman Precision CNC Works', gstVerified: true },
  },
  {
    id: 'demo-seller-3',
    slug: '220-gsm-combed-cotton-corporate-polo-tshirts-tirupur',
    listingType: 'SELLER_BUSINESS',
    title: '220 GSM Combed Cotton Pique Corporate Polo T-Shirts with Logo Embroidery',
    description: 'Export-grade bio-washed 100% combed compact cotton pique polo shirts for corporate uniforms & private-label retail brands.',
    price: 235,
    moq: 200,
    moqUnit: 'Pieces',
    serviceCoverage: 'GLOBAL_EXPORT',
    companyName: 'Tirupur KnitCraft Exports',
    businessType: 'EXPORTER',
    gstin: '33AADCT4180L1Z8',
    currencyCode: 'INR',
    countryCode: 'IN',
    category: 'Wholesale, Apparel & FMCG',
    state: 'Tamil Nadu',
    city: 'Tirupur',
    location: 'Avinashi Road, Tirupur',
    images: JSON.stringify(['/images/demo/v2-corporate-polo-apparel.svg']),
    isFeatured: true,
    views: 87,
    createdAt: new Date().toISOString(),
    user: { id: 'demo-s-3', name: 'Karthik Subramanian', role: 'PREMIUM', companyName: 'Tirupur KnitCraft Exports', gstVerified: true },
  },
  {
    id: 'demo-seller-4',
    slug: 'commercial-bifacial-550wp-solar-panel-hybrid-inverter-kit-ahmedabad',
    listingType: 'SELLER_BUSINESS',
    title: 'Commercial 550Wp Mono-PERC Bifacial Solar Modules & 3-Phase Inverter Kit',
    description: 'ALMM & BIS certified N-Type TOPCon / Mono-PERC 550Wp bifacial solar PV modules supplied in pallet or factory rooftop BoM kits.',
    price: 36500,
    moq: 10,
    moqUnit: 'Units',
    serviceCoverage: 'PAN_INDIA',
    companyName: 'SuryaGrid Clean Energy Systems',
    businessType: 'WHOLESALER',
    gstin: '24AADCS9104H1Z9',
    currencyCode: 'INR',
    countryCode: 'IN',
    category: 'Solar & Energy Equipment',
    state: 'Gujarat',
    city: 'Ahmedabad',
    location: 'Sanand GIDC, Ahmedabad',
    images: JSON.stringify(['/images/demo/v2-solar-hybrid-system.svg']),
    isFeatured: true,
    views: 105,
    createdAt: new Date().toISOString(),
    user: { id: 'demo-s-4', name: 'Chirag Patel', role: 'PREMIUM', companyName: 'SuryaGrid Clean Energy Systems', gstVerified: true },
  },
  {
    id: 'demo-seller-5',
    slug: 'ss-304-316l-seamless-industrial-pipes-tubes-bhubaneswar',
    listingType: 'SELLER_BUSINESS',
    title: 'ASTM A312 SS 304 & SS 316L Seamless Industrial Pipes, Tubes & Flanges',
    description: 'Ready-stock distributor of ASTM A312 stainless steel seamless pipes, dairy-grade tubes, and weld-neck flanges with MTC 3.1.',
    price: 290,
    moq: 500,
    moqUnit: 'Kg',
    serviceCoverage: 'PAN_INDIA',
    companyName: 'Kalinga Industrial Steel & Tubes',
    businessType: 'DISTRIBUTOR',
    gstin: '21AABCK7390P1Z4',
    currencyCode: 'INR',
    countryCode: 'IN',
    category: 'Construction Materials & Tools',
    state: 'Odisha',
    city: 'Bhubaneswar',
    location: 'Mancheswar Estate, Bhubaneswar',
    images: JSON.stringify(['/images/demo/v2-stainless-steel-pipes.svg']),
    isFeatured: false,
    views: 64,
    createdAt: new Date().toISOString(),
    user: { id: 'demo-s-5', name: 'Subrat Mohanty', role: 'PREMIUM', companyName: 'Kalinga Industrial Steel & Tubes', gstVerified: true },
  },
  {
    id: 'demo-seller-6',
    slug: 'custom-b2b-erp-dealer-ordering-portal-app-development-bengaluru',
    listingType: 'SELLER_BUSINESS',
    title: 'Custom B2B Dealer Ordering App, GST Inventory ERP & Workflow Software',
    description: 'Distributor order-booking mobile apps (iOS/Android), multi-warehouse GST billing portals, and Tally/SAP API integrations.',
    price: 145000,
    moq: 1,
    moqUnit: 'Projects',
    serviceCoverage: 'GLOBAL_EXPORT',
    companyName: 'NexaFlow Enterprise Software LLP',
    businessType: 'SERVICE_PROVIDER',
    gstin: '29AAFCN3821Q1Z3',
    currencyCode: 'INR',
    countryCode: 'IN',
    category: 'B2B Services, IT & Agencies',
    state: 'Karnataka',
    city: 'Bengaluru',
    location: 'HSR Layout, Bengaluru',
    images: JSON.stringify(['/images/demo/v2-erp-software-agency.svg']),
    isFeatured: false,
    views: 79,
    createdAt: new Date().toISOString(),
    user: { id: 'demo-s-6', name: 'Ananya Rao', role: 'PREMIUM', companyName: 'NexaFlow Enterprise Software LLP', gstVerified: true },
  },
]

export async function ensureMarketplaceDemoSeed(): Promise<void> {
  if (seedVerifiedInMemory) return
  if (!seedPromiseInFlight) {
    seedPromiseInFlight = runSeedOnce().finally(() => {
      seedPromiseInFlight = null
    })
  }
  await seedPromiseInFlight
}
