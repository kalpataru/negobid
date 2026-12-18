import bcrypt from 'bcryptjs'
import prisma from '@/lib/prisma'
import type { SellerStorefrontSummary } from '@/components/seller-storefront-card'

const SEED_MARKER_KEY = 'demo_marketplace_seeded_v5'

let seedVerifiedInMemory = false
let seedPromiseInFlight: Promise<void> | null = null

export interface DemoSellerDef {
  email: string
  username: string
  name: string
  companyName: string
  businessType: string
  gstin: string
  phone: string
  city: string
  state: string
  primaryCategory: string
  serviceCoverage: string
}

export const DEMO_SELLERS: DemoSellerDef[] = [
  {
    email: 'sales.apexpack@demo.negobid.com',
    username: 'apex-corrugation-pune',
    name: 'Rajesh Kulkarni',
    companyName: 'Apex Corrugation & Print Pvt. Ltd.',
    businessType: 'MANUFACTURER',
    gstin: '27AABCA8412K1Z5',
    phone: '+919822014501',
    city: 'Pune',
    state: 'Maharashtra',
    primaryCategory: 'Packaging, Printing & Branding',
    serviceCoverage: 'PAN_INDIA',
  },
  {
    email: 'quotes.vardhmancnc@demo.negobid.com',
    username: 'vardhman-precision-cnc',
    name: 'Senthil Murugan',
    companyName: 'Vardhman Precision CNC Works',
    businessType: 'MANUFACTURER',
    gstin: '33AACCV5921M1Z2',
    phone: '+919843019822',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    primaryCategory: 'Industrial, Machinery & Raw Materials',
    serviceCoverage: 'GLOBAL_EXPORT',
  },
  {
    email: 'exports.knitcraft@demo.negobid.com',
    username: 'tirupur-knitcraft-exports',
    name: 'Karthik Subramanian',
    companyName: 'Tirupur KnitCraft Exports',
    businessType: 'EXPORTER',
    gstin: '33AADCT4180L1Z8',
    phone: '+919894022310',
    city: 'Tirupur',
    state: 'Tamil Nadu',
    primaryCategory: 'Wholesale, Apparel & FMCG',
    serviceCoverage: 'GLOBAL_EXPORT',
  },
  {
    email: 'desk.kalingasteel@demo.negobid.com',
    username: 'kalinga-steel-tubes',
    name: 'Subrat Mohanty',
    companyName: 'Kalinga Industrial Steel & Tubes',
    businessType: 'DISTRIBUTOR',
    gstin: '21AABCK7390P1Z4',
    phone: '+919437018845',
    city: 'Bhubaneswar',
    state: 'Odisha',
    primaryCategory: 'Construction Materials & Tools',
    serviceCoverage: 'PAN_INDIA',
  },
  {
    email: 'epc.suryagrid@demo.negobid.com',
    username: 'suryagrid-clean-energy',
    name: 'Chirag Patel',
    companyName: 'SuryaGrid Clean Energy Systems',
    businessType: 'WHOLESALER',
    gstin: '24AADCS9104H1Z9',
    phone: '+919825033190',
    city: 'Ahmedabad',
    state: 'Gujarat',
    primaryCategory: 'Solar & Energy Equipment',
    serviceCoverage: 'PAN_INDIA',
  },
  {
    email: 'hello.nexaflow@demo.negobid.com',
    username: 'nexaflow-enterprise-it',
    name: 'Ananya Rao',
    companyName: 'NexaFlow Enterprise Software LLP',
    businessType: 'SERVICE_PROVIDER',
    gstin: '29AAFCN3821Q1Z3',
    phone: '+919880145209',
    city: 'Bengaluru',
    state: 'Karnataka',
    primaryCategory: 'B2B Services, IT & Agencies',
    serviceCoverage: 'GLOBAL_EXPORT',
  },
  {
    email: 'orders.suratpoly@demo.negobid.com',
    username: 'surat-polyplast-containers',
    name: 'Mehul Desai',
    companyName: 'Surat PolyPlast & Containers Ltd.',
    businessType: 'MANUFACTURER',
    gstin: '24AABCS6192R1Z6',
    phone: '+919879112405',
    city: 'Surat',
    state: 'Gujarat',
    primaryCategory: 'Packaging, Printing & Branding',
    serviceCoverage: 'PAN_INDIA',
  },
  {
    email: 'projects.voltedge@demo.negobid.com',
    username: 'voltedge-switchgear-noida',
    name: 'Gaurav Sharma',
    companyName: 'VoltEdge Switchgear & Automation',
    businessType: 'MANUFACTURER',
    gstin: '09AADCV4408N1Z2',
    phone: '+919811408721',
    city: 'Noida',
    state: 'Uttar Pradesh',
    primaryCategory: 'Industrial, Machinery & Raw Materials',
    serviceCoverage: 'PAN_INDIA',
  },
  {
    email: 'supply.medshield@demo.negobid.com',
    username: 'medshield-disposables-chennai',
    name: 'Dr. Aravind Krishnan',
    companyName: 'MedShield Disposables & Labware',
    businessType: 'WHOLESALER',
    gstin: '33AABCM7231F1Z1',
    phone: '+919840271934',
    city: 'Chennai',
    state: 'Tamil Nadu',
    primaryCategory: 'Medical & Healthcare Equipment',
    serviceCoverage: 'GLOBAL_EXPORT',
  },
  {
    email: 'sales.sutlejracking@demo.negobid.com',
    username: 'sutlej-heavy-racking',
    name: 'Harpreet Singh Gill',
    companyName: 'Sutlej Heavy Racking & Storage',
    businessType: 'MANUFACTURER',
    gstin: '03AADCS8815K1Z7',
    phone: '+919815064319',
    city: 'Ludhiana',
    state: 'Punjab',
    primaryCategory: 'Commercial & Office Furniture',
    serviceCoverage: 'PAN_INDIA',
  },
  {
    email: 'trade.malabarspice@demo.negobid.com',
    username: 'malabar-spice-agro-exports',
    name: 'Mathew Varghese',
    companyName: 'Malabar Spice & Agro Exports',
    businessType: 'EXPORTER',
    gstin: '32AABCM5194D1Z4',
    phone: '+919447139208',
    city: 'Kochi',
    state: 'Kerala',
    primaryCategory: 'Food, Catering & Produce',
    serviceCoverage: 'GLOBAL_EXPORT',
  },
  {
    email: 'fleet.swifthaul@demo.negobid.com',
    username: 'swifthaul-3pl-freight',
    name: 'Rohit Malhotra',
    companyName: 'SwiftHaul 3PL & Cold-Chain Cargo',
    businessType: 'SERVICE_PROVIDER',
    gstin: '06AADCS3409J1Z5',
    phone: '+919810754920',
    city: 'Gurugram',
    state: 'Haryana',
    primaryCategory: 'Packers, Movers & Transport',
    serviceCoverage: 'PAN_INDIA',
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
  {
    email: 'purchase.zenithpharma@demo.negobid.com',
    username: 'zenith-lifesciences-mumbai',
    name: 'Neha Bhatia',
    companyName: 'Zenith LifeSciences & Healthcare Ltd.',
    businessType: 'MANUFACTURER',
    gstin: '27AABCZ4910L1Z3',
  },
]

const SELLER_LISTINGS_SEED = [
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
      'Direct factory supply of high-compression 5-ply and 7-ply virgin kraft corrugated master cartons and die-cut e-commerce mailer boxes.\n\n• Paper GSM: 150–220 GSM Virgin Kraft top liner (Burst Factor 22 to 28)\n• Printing: Up to 4-color Flexo or Multicolor Offset Laminated branding\n• Testing: Compression, moisture & cobb-value lab report included with every batch.',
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
      'ISO 9001:2015 certified CNC turning and VMC milling job-work and OEM component manufacturing as per CAD / STEP / PDF drawings.\n\n• Materials: SS 304, SS 316L, EN8, Brass CuZn39Pb3, Aluminum 6061-T6\n• Tolerance: ±0.01 mm repeatable accuracy with CMM inspection report.',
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
      'Export-grade bio-washed 100% combed compact cotton pique polo shirts manufactured for corporate uniforms, retail private labels, and institutional teams.\n\n• Fabric: 220–240 GSM Honeycomb Pique, pre-shrunk & color-fast\n• Branding: High-density multi-head embroidery or HD screen print.',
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
      'ALMM & BIS certified N-Type TOPCon / Mono-PERC 550Wp–580Wp bifacial solar PV modules supplied in pallet quantities or complete factory rooftop BoM kits with 27-year linear power warranty.',
  },
  {
    slug: '50l-200l-hdpe-blow-moulded-industrial-chemical-drums-surat',
    sellerKey: 'surat-polyplast-containers',
    title: '50L & 210L UN-Certified Blow-Moulded HDPE Industrial Chemical Drums',
    category: 'Packaging, Printing & Branding',
    price: 640,
    moq: 150,
    moqUnit: 'Pieces',
    leadTimeDays: 5,
    supplyCapacity: '45,000 Drums / Month',
    serviceCoverage: 'PAN_INDIA',
    allowSampleRequest: true,
    isFeatured: true,
    state: 'Gujarat',
    city: 'Surat',
    location: 'Sachin GIDC, Surat, Gujarat',
    image: '/images/demo/v2-hdpe-chemical-drums.svg',
    description:
      'High-molecular-weight virgin HM-HDPE narrow-mouth L-ring drums and open-top carboys engineered for specialty chemicals, agro-liquids, pharma solvents, and edible oils.\n\n• Leak-proof EPDM gasket bung caps & drop-test certified wall thickness.',
  },
  {
    slug: 'lt-pcc-mcc-apfc-industrial-electrical-control-panels-noida',
    sellerKey: 'voltedge-switchgear-noida',
    title: 'CPRI-Tested LT PCC, MCC & Automatic Power Factor (APFC) Control Panels',
    category: 'Industrial, Machinery & Raw Materials',
    price: 68000,
    moq: 1,
    moqUnit: 'Units',
    leadTimeDays: 14,
    supplyCapacity: '65 Panels / Month',
    serviceCoverage: 'PAN_INDIA',
    allowSampleRequest: false,
    isFeatured: true,
    state: 'Uttar Pradesh',
    city: 'Noida',
    location: 'Sector 63 Industrial Area, Noida, Uttar Pradesh',
    image: '/images/demo/v2-electrical-control-panel.svg',
    description:
      'Custom-engineered IP54 / IP65 7-tank powder-coated CRCA electrical control panels built with L&T / Schneider / ABB switchgear, copper/aluminum busbars, and PLC/VFD automation.',
  },
  {
    slug: 'powder-free-medical-nitrile-examination-gloves-bulk-chennai',
    sellerKey: 'medshield-disposables-chennai',
    title: 'CE & ISO 13485 Powder-Free Medical Nitrile Examination Gloves (100 Pcs/Box)',
    category: 'Medical & Healthcare Equipment',
    price: 265,
    moq: 200,
    moqUnit: 'Boxes',
    leadTimeDays: 4,
    supplyCapacity: '80,000 Boxes / Month',
    serviceCoverage: 'GLOBAL_EXPORT',
    allowSampleRequest: true,
    isFeatured: false,
    state: 'Tamil Nadu',
    city: 'Chennai',
    location: 'Ambattur Industrial Estate, Chennai, Tamil Nadu',
    image: '/images/demo/v2-medical-nitrile-gloves.svg',
    description:
      '4.5-mil textured-fingertip chemotherapy & lab-tested nitrile examination gloves (AQL 1.5) for hospital networks, diagnostic chains, cleanrooms, and pharmaceutical plants.',
  },
  {
    slug: 'heavy-duty-warehouse-selective-pallet-racking-system-ludhiana',
    sellerKey: 'sutlej-heavy-racking',
    title: 'Heavy-Duty Warehouse Selective Pallet Racking System (2,000 kg / Level)',
    category: 'Commercial & Office Furniture',
    price: 14800,
    moq: 5,
    moqUnit: 'Units',
    leadTimeDays: 10,
    supplyCapacity: '600 Bays / Month',
    serviceCoverage: 'PAN_INDIA',
    allowSampleRequest: false,
    isFeatured: true,
    state: 'Punjab',
    city: 'Ludhiana',
    location: 'Focal Point Phase V, Ludhiana, Punjab',
    image: '/images/demo/v2-heavy-pallet-racking.svg',
    description:
      'Cold-rolled high-tensile steel upright frames and box step-beams for 3PL warehouses, FMCG distribution centers, and cold rooms up to 11 meters height with on-site installation.',
  },
  {
    slug: 'export-grade-alleppey-turmeric-cumin-whole-spices-bulk-kochi',
    sellerKey: 'malabar-spice-agro-exports',
    title: 'APEDA Export-Grade High-Curcumin Turmeric, Cumin & Black Pepper (25kg PP Bags)',
    category: 'Food, Catering & Produce',
    price: 172,
    moq: 500,
    moqUnit: 'Kg',
    leadTimeDays: 6,
    supplyCapacity: '200 Metric Tons / Month',
    serviceCoverage: 'GLOBAL_EXPORT',
    allowSampleRequest: true,
    isFeatured: false,
    state: 'Kerala',
    city: 'Kochi',
    location: 'Willingdon Island Export Zone, Kochi, Kerala',
    image: '/images/demo/v2-spices-agro-export.svg',
    description:
      'Steam-sterilized, Sortex-cleaned Indian whole and ground spices (5%+ Curcumin Alleppey Finger Turmeric, Tellicherry TGSEB Black Pepper, 99.5% Singapore-quality Cumin) with Spices Board COA & Phytosanitary docs.',
  },
  {
    slug: 'dedicated-32ft-container-ftl-freight-3pl-warehousing-gurugram',
    sellerKey: 'swifthaul-3pl-freight',
    title: 'Pan-India 32ft SXL/MXL Container FTL Freight & Temperature-Controlled 3PL',
    category: 'Packers, Movers & Transport',
    price: 28500,
    moq: 1,
    moqUnit: 'Projects',
    leadTimeDays: 2,
    supplyCapacity: '240 GPS Fleet Trucks',
    serviceCoverage: 'PAN_INDIA',
    allowSampleRequest: false,
    isFeatured: false,
    state: 'Haryana',
    city: 'Gurugram',
    location: 'Bilaspur Logistics Corridor, Gurugram, Haryana',
    image: '/images/demo/v2-freight-logistics-fleet.svg',
    description:
      'Contracted B2B line-haul freight across Delhi NCR, Mumbai, Pune, Ahmedabad, Bengaluru, Hyderabad, and Chennai with live GPS telematics, e-POD integration, and bonded 3PL pallet storage.',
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
      'Ready-stock distributor of ASTM A312 / A213 stainless steel seamless and ERW pipes, dairy-grade tubes, weld-neck flanges, and elbow fittings with Original Mill Test Certificate (MTC 3.1).',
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
      'Dedicated product engineering team building distributor order-booking mobile apps (iOS/Android), multi-warehouse GST billing portals, and Tally/SAP API integrations.',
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
      '3-layer laminated stand-up zipper pouches engineered for specialty coffee, dry fruits, spices, snacks, and nutraceutical powders with FSSAI food-contact compliant inks.',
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
      'Turnkey fabrication of heavy-gauge 16 SWG food-grade SS 304 commercial kitchen equipment for hotels, industrial canteens, hospitals, and cloud kitchens.',
  },
]

const RFQ_DEFINITIONS_SEED = [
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
      'Looking for GST-registered corrugated box manufacturers for recurring monthly supply of 25,000 master cartons (450 × 320 × 280 mm, 5-Ply Virgin Kraft, BF 24+, 2-color flexo branding) delivered to Bhiwandi, Mumbai.',
    bids: [
      {
        sellerKey: 'apex-corrugation-pune',
        unitPrice: 26.5,
        deliveryDays: 7,
        moq: 5000,
        paymentTerms: '30% Advance, 70% Before Dispatch',
        sampleAvailable: true,
        proposalNote:
          'We manufacture 24 BF virgin kraft 5-ply cartons at our Chakan Pune plant. Rate ₹26.50/box inclusive of 2-color flexo print & Bhiwandi freight.',
      },
      {
        sellerKey: 'surat-polyplast-containers',
        unitPrice: 27.8,
        deliveryDays: 9,
        moq: 10000,
        paymentTerms: '50% Advance, 50% On Completion',
        sampleAvailable: true,
        proposalNote:
          'Moisture-resistant 5-ply cartons with burst test certificate dispatched directly via 32ft container.',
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
      'Sourcing ISO-certified CNC turning shop for 4,000 pieces of SS 304 machined flange bushings (OD 38 mm × ID 22 mm × Length 45 mm) with 10-piece pilot QC batch and MTC 3.1 report.',
    bids: [
      {
        sellerKey: 'vardhman-precision-cnc',
        unitPrice: 128,
        deliveryDays: 14,
        moq: 1000,
        paymentTerms: '30% Advance, 70% Before Dispatch',
        sampleAvailable: true,
        proposalNote:
          'ISO 9001 CNC turning facility in Coimbatore. ₹128/pc with Jindal SS304 MTC & CMM dimensional report.',
      },
      {
        sellerKey: 'kalinga-steel-tubes',
        unitPrice: 139,
        deliveryDays: 16,
        moq: 2000,
        paymentTerms: '50% Advance, 50% On Completion',
        sampleAvailable: true,
        proposalNote: '₹139/pc with ultrasonic cleaning, passivation, and VCI anti-rust packing.',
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
      'Need 1,500 navy-blue corporate polo t-shirts in 220+ GSM bio-washed combed cotton with front chest logo embroidery across S, M, L, XL, and 2XL.',
    bids: [
      {
        sellerKey: 'tirupur-knitcraft-exports',
        unitPrice: 218,
        deliveryDays: 10,
        moq: 300,
        paymentTerms: '30% Advance, 70% Before Dispatch',
        sampleAvailable: true,
        proposalNote:
          'Direct Tirupur mill-knitted 230 GSM compact combed cotton pique with Tajima chest embroidery at ₹218/pc delivered to Bengaluru.',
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
      'Procuring 40,000 custom-printed 250g stand-up barrier pouches (Matte BOPP + Aluminum Foil + Food-Grade LDPE) with heavy-duty zipper and degassing valve.',
    bids: [
      {
        sellerKey: 'apex-corrugation-pune',
        unitPrice: 4.45,
        deliveryDays: 14,
        moq: 10000,
        paymentTerms: '50% Advance, 50% On Completion',
        sampleAvailable: true,
        proposalNote:
          '₹4.45/pouch including imported degassing valve & solvent-less food-grade lamination.',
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
      'Inviting turnkey supply & installation quotes (per kW rate) for a 30kW 3-phase on-grid rooftop solar plant with Tier-1 ALMM 550Wp+ bifacial modules and string inverter.',
    bids: [
      {
        sellerKey: 'suryagrid-clean-energy',
        unitPrice: 35800,
        deliveryDays: 15,
        moq: 10,
        paymentTerms: 'Milestone-Based Payment',
        sampleAvailable: false,
        proposalNote:
          '₹35,800/kW complete BoM (555Wp TOPCon bifacial modules + 30kW inverter + rail structure) delivered to Medchal.',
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
      'Seeking an experienced software agency to deliver a branded dealer order-booking app for 350+ regional distributors with SKU slab pricing and two-way Tally Prime sync.',
    bids: [
      {
        sellerKey: 'nexaflow-enterprise-it',
        unitPrice: 148000,
        deliveryDays: 28,
        moq: 1,
        paymentTerms: 'Milestone-Based Payment',
        sampleAvailable: true,
        proposalNote:
          'Fixed ₹1.48L quote covering Android + iOS apps, web admin panel, Tally Prime connector & 90 days SLA.',
      },
    ],
  },
  {
    slug: 'rfq-1200-hdpe-50l-narrow-mouth-chemical-drums-vadodara',
    buyerIdx: 2,
    title: 'RFQ: 1,200 Virgin HM-HDPE 50-Litre Narrow-Mouth Chemical Carboys (UN Certified)',
    category: 'Packaging, Printing & Branding',
    quantity: 1200,
    unit: 'Pieces',
    budgetMin: 580,
    budgetMax: 660,
    price: 660,
    deliveryTimeline: 'Within 7 Days',
    state: 'Gujarat',
    city: 'Vadodara',
    location: 'Nandesari GIDC, Vadodara, Gujarat',
    image: '/images/demo/v2-hdpe-chemical-drums.svg',
    description:
      'Urgent requirement for 1,200 blue virgin HM-HDPE 50L jerrycans/drums (2.4 kg net weight, tamper-evident vented cap) for specialty solvent export dispatch from Nandesari GIDC.',
    bids: [
      {
        sellerKey: 'surat-polyplast-containers',
        unitPrice: 615,
        deliveryDays: 4,
        moq: 200,
        paymentTerms: '30% Advance, 70% Before Dispatch',
        sampleAvailable: true,
        proposalNote:
          'Ready moulding capacity at Sachin GIDC Surat (2.5 hrs from Vadodara). ₹615/drum UN-grade 2.45kg weight including vented EPDM seal.',
      },
    ],
  },
  {
    slug: 'rfq-250-kvar-apfc-lt-pcc-electrical-panel-pune',
    buyerIdx: 1,
    title: 'RFQ: 400A LT PCC & 250 kVAr Thyristor-Switched APFC Electrical Panel',
    category: 'Industrial, Machinery & Raw Materials',
    quantity: 2,
    unit: 'Units',
    budgetMin: 125000,
    budgetMax: 155000,
    price: 155000,
    deliveryTimeline: '15–30 Days',
    state: 'Maharashtra',
    city: 'Pune',
    location: 'Ranjangaon MIDC, Pune, Maharashtra',
    image: '/images/demo/v2-electrical-control-panel.svg',
    description:
      'Inviting CPRI-approved electrical panel builders to quote 2 sets of 400A Incomer PCC + 250 kVAr detuned reactor APFC panels using Schneider/L&T MCCBs and heavy-duty MPP capacitors.',
    bids: [
      {
        sellerKey: 'voltedge-switchgear-noida',
        unitPrice: 136500,
        deliveryDays: 16,
        moq: 1,
        paymentTerms: '30% Advance, 70% Before Dispatch',
        sampleAvailable: false,
        proposalNote:
          '₹1,36,500/panel complete with Schneider Compact NSX MCCB, Epcos heavy-duty capacitors, 7% detuned copper reactor & GA drawing within 48 hrs.',
      },
    ],
  },
  {
    slug: 'rfq-3000-boxes-powder-free-nitrile-gloves-mumbai',
    buyerIdx: 2,
    title: 'RFQ: 3,000 Boxes Medical Powder-Free Blue Nitrile Examination Gloves (M & L)',
    category: 'Medical & Healthcare Equipment',
    quantity: 3000,
    unit: 'Boxes',
    budgetMin: 240,
    budgetMax: 280,
    price: 280,
    deliveryTimeline: 'Within 7 Days',
    state: 'Maharashtra',
    city: 'Mumbai',
    location: 'Turbhe MIDC, Navi Mumbai, Maharashtra',
    image: '/images/demo/v2-medical-nitrile-gloves.svg',
    description:
      'Quarterly hospital & lab procurement of 3,000 boxes (100 gloves/box) CE & ISO 13485 certified powder-free nitrile examination gloves (1,800 Medium + 1,200 Large).',
    bids: [
      {
        sellerKey: 'medshield-disposables-chennai',
        unitPrice: 252,
        deliveryDays: 5,
        moq: 500,
        paymentTerms: '100% Against Delivery / Inspection',
        sampleAvailable: true,
        proposalNote:
          'Fresh batch in stock (3.5-year shelf life, EN 455 & ASTM D6319 certified). ₹252/box landed Navi Mumbai.',
      },
    ],
  },
  {
    slug: 'rfq-80-bays-heavy-duty-warehouse-pallet-racking-bengaluru',
    buyerIdx: 1,
    title: 'RFQ: 80 Bays Heavy-Duty Selective Warehouse Pallet Racking (G+3 Levels, 2T/Level)',
    category: 'Commercial & Office Furniture',
    quantity: 80,
    unit: 'Units',
    budgetMin: 13500,
    budgetMax: 16000,
    price: 16000,
    deliveryTimeline: '15–30 Days',
    state: 'Karnataka',
    city: 'Bengaluru',
    location: 'Nelamangala Logistics Hub, Bengaluru, Karnataka',
    image: '/images/demo/v2-heavy-pallet-racking.svg',
    description:
      'Setting up a 35,000 sq.ft 3PL fulfillment center in Nelamangala. Require 80 bays of 2,700 mm wide × 6,000 mm high selective pallet racking (2,000 kg UDL per beam level) including anchoring & erection.',
    bids: [
      {
        sellerKey: 'sutlej-heavy-racking',
        unitPrice: 14200,
        deliveryDays: 18,
        moq: 10,
        paymentTerms: '30% Advance, 70% Before Dispatch',
        sampleAvailable: false,
        proposalNote:
          '₹14,200/bay inclusive of 90mm×70mm×2.0mm CR upright frames, box step-beams, safety locks & full Bengaluru installation crew.',
      },
    ],
  },
  {
    slug: 'rfq-12-mt-sortex-turmeric-finger-cumin-seeds-ahmedabad',
    buyerIdx: 0,
    title: 'RFQ: 12 Metric Tons Sortex-Cleaned Turmeric Finger (4.5%+ Curcumin) & Cumin',
    category: 'Food, Catering & Produce',
    quantity: 12000,
    unit: 'Kg',
    budgetMin: 158,
    budgetMax: 182,
    price: 182,
    deliveryTimeline: 'Within 15 Days',
    state: 'Gujarat',
    city: 'Ahmedabad',
    location: 'Changodar Food Park, Ahmedabad, Gujarat',
    image: '/images/demo/v2-spices-agro-export.svg',
    description:
      'Procuring 8 MT double-polished/unpolished high-curcumin turmeric fingers and 4 MT 99.5% machine-cleaned cumin seeds packed in new 25 kg food-grade PP laminated bags with NABL pesticide-residue COA.',
    bids: [
      {
        sellerKey: 'malabar-spice-agro-exports',
        unitPrice: 166,
        deliveryDays: 7,
        moq: 1000,
        paymentTerms: '30% Advance, 70% Before Dispatch',
        sampleAvailable: true,
        proposalNote:
          'APEDA-registered spice house. 5.1% lab-tested curcumin turmeric + 99.5% Sortex cumin blended lot average ₹166/kg with Eurofins/NABL COA.',
      },
    ],
  },
  {
    slug: 'rfq-monthly-32ft-container-trucks-mumbai-delhi-bengaluru',
    buyerIdx: 0,
    title: 'RFQ: Monthly 18 Trips — 32ft MXL Closed-Body Container Trucks (Mumbai–NCR–BLR)',
    category: 'Packers, Movers & Transport',
    quantity: 18,
    unit: 'Projects',
    budgetMin: 26000,
    budgetMax: 32000,
    price: 32000,
    deliveryTimeline: 'Monthly Recurring Contract',
    state: 'Maharashtra',
    city: 'Mumbai',
    location: 'JNPT / Panvel Corridor, Mumbai, Maharashtra',
    image: '/images/demo/v2-freight-logistics-fleet.svg',
    description:
      'Inviting asset-owning fleet operators & 3PL transporters for an annual rate contract covering ~18 monthly FTL dispatches in 32ft MXL (14.5 MT payload) GPS-tracked closed container trucks.',
    bids: [
      {
        sellerKey: 'swifthaul-3pl-freight',
        unitPrice: 27800,
        deliveryDays: 2,
        moq: 1,
        paymentTerms: 'Net 15 / Net 30 Credit (Verified Buyers)',
        sampleAvailable: false,
        proposalNote:
          'Company-owned BS6 32ft MXL fleet with 24×7 control-tower GPS link, zero transshipment guarantee & Net-15 GST freight billing.',
      },
    ],
  },
]

export const STATIC_FALLBACK_SELLERS: SellerStorefrontSummary[] = DEMO_SELLERS.map((s, idx) => {
  const matchingProducts = SELLER_LISTINGS_SEED.filter(p => p.sellerKey === s.username)
  return {
    sellerId: `demo-seller-user-${idx + 1}`,
    handle: s.username,
    companyName: s.companyName,
    businessType: s.businessType,
    gstin: s.gstin,
    gstVerified: true,
    cityState: `${s.city}, ${s.state}`,
    primaryCategory: s.primaryCategory,
    serviceCoverage: s.serviceCoverage,
    productCount: Math.max(matchingProducts.length, 1),
    sampleTitles:
      matchingProducts.length > 0
        ? matchingProducts.map(m => m.title)
        : [s.primaryCategory],
  }
})

export const STATIC_FALLBACK_PRODUCTS = SELLER_LISTINGS_SEED.map((item, idx) => {
  const matchedSellerIdx = DEMO_SELLERS.findIndex(s => s.username === item.sellerKey)
  const sellerIdx = matchedSellerIdx >= 0 ? matchedSellerIdx : 0
  const seller = DEMO_SELLERS[sellerIdx]
  return {
    id: `demo-prod-${idx + 1}`,
    slug: item.slug,
    listingType: 'SELLER_BUSINESS',
    title: item.title,
    description: item.description.slice(0, 220),
    price: item.price,
    moq: item.moq,
    moqUnit: item.moqUnit,
    serviceCoverage: item.serviceCoverage,
    companyName: seller.companyName,
    businessType: seller.businessType,
    gstin: seller.gstin,
    currencyCode: 'INR',
    countryCode: 'IN',
    category: item.category,
    state: item.state,
    city: item.city,
    location: `${item.city}, ${item.state}`,
    images: JSON.stringify([`${item.image}?v=3`]),
    isFeatured: item.isFeatured,
    views: 68 + idx * 9,
    createdAt: new Date().toISOString(),
    userId: `demo-seller-user-${sellerIdx + 1}`,
    user: {
      id: `demo-seller-user-${sellerIdx + 1}`,
      name: seller.name,
      username: seller.username,
      role: 'PREMIUM',
      companyName: seller.companyName,
      businessType: seller.businessType,
      gstin: seller.gstin,
      gstVerified: true,
    },
  }
})

export const STATIC_FALLBACK_RFQS = RFQ_DEFINITIONS_SEED.map((rfq, idx) => {
  const buyer = DEMO_BUYERS[rfq.buyerIdx] || DEMO_BUYERS[0]
  return {
    id: `demo-rfq-${idx + 1}`,
    slug: rfq.slug,
    listingType: 'BUYER_REQUIREMENT',
    title: rfq.title,
    description: rfq.description.slice(0, 220),
    price: rfq.price,
    budgetMin: rfq.budgetMin,
    budgetMax: rfq.budgetMax,
    quantity: rfq.quantity,
    unit: rfq.unit,
    deliveryTimeline: rfq.deliveryTimeline,
    rfqPrivacyMode: 'MASKED',
    bidCount: rfq.bids.length,
    currencyCode: 'INR',
    countryCode: 'IN',
    companyName: buyer.companyName,
    category: rfq.category,
    state: rfq.state,
    city: rfq.city,
    location: `${rfq.city}, ${rfq.state}`,
    images: JSON.stringify([`${rfq.image}?v=3`]),
    isFeatured: idx < 6,
    views: 72 + idx * 8,
    createdAt: new Date().toISOString(),
    user: {
      id: `demo-buyer-user-${rfq.buyerIdx + 1}`,
      name: buyer.name,
      role: 'USER',
      companyName: buyer.companyName,
      gstVerified: true,
    },
  }
})

export const STATIC_FALLBACK_ADS = [
  ...STATIC_FALLBACK_PRODUCTS,
  ...STATIC_FALLBACK_RFQS,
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

    const demoPasswordHash = await bcrypt.hash('Demo@NegoBid2026!', 10)

    const sellerUsers: Record<string, { id: string; def: DemoSellerDef }> = {}
    for (const s of DEMO_SELLERS) {
      const user = await prisma.user.upsert({
        where: { email: s.email },
        update: {
          username: s.username,
          companyName: s.companyName,
          businessType: s.businessType,
          gstin: s.gstin,
          gstVerified: true,
          emailVerified: true,
        },
        create: {
          email: s.email,
          username: s.username,
          name: s.name,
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
        update: { emailVerified: true, companyName: b.companyName },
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

    // 1. Upsert all 14 Seller Products & Services across 12 Verified Storefronts
    for (const item of SELLER_LISTINGS_SEED) {
      const seller = sellerUsers[item.sellerKey]
      if (!seller) continue

      await prisma.ad.upsert({
        where: { slug: item.slug },
        update: {
          status: 'ACTIVE',
          deletedAt: null,
          images: JSON.stringify([`${item.image}?v=3`]),
          companyName: seller.def.companyName,
          businessType: seller.def.businessType,
          gstin: seller.def.gstin,
        },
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
          images: JSON.stringify([`${item.image}?v=3`]),
          status: 'ACTIVE',
          isFeatured: item.isFeatured,
          views: 48 + Math.floor(Math.random() * 90),
          userId: seller.id,
        },
      })
    }

    // 2. Upsert all 12 Posted Buyer Requirements (RFQs) + Competing Supplier Bids
    for (const rfq of RFQ_DEFINITIONS_SEED) {
      const buyer = buyerUsers[rfq.buyerIdx] || buyerUsers[0]
      if (!buyer) continue

      const deadlineDate = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000)

      const createdAd = await prisma.ad.upsert({
        where: { slug: rfq.slug },
        update: {
          status: 'ACTIVE',
          deletedAt: null,
          bidCount: rfq.bids.length,
          images: JSON.stringify([`${rfq.image}?v=3`]),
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
          images: JSON.stringify([`${rfq.image}?v=3`]),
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

    // 3. Seed realistic 7-day PageView visitor sessions strictly on demo storefronts, products & RFQs
    const existingDemoViews = await prisma.pageView.count({
      where: { referrer: 'https://negobid.com/demo-seed-v5' },
    })
    if (existingDemoViews === 0) {
      const sampleHubs = [
        'Mumbai, MH',
        'Pune, MH',
        'Bengaluru, KA',
        'New Delhi, DL',
        'Ahmedabad, GJ',
        'Hyderabad, TS',
        'Chennai, TN',
      ]
      const demoPageViews: {
        url: string
        referrer: string
        ip: string
        location: string
        device: string
        timeSpent: number
        userId: string | null
        createdAt: Date
      }[] = []

      // Buyers & guests visiting demo Seller Storefronts & Products
      SELLER_LISTINGS_SEED.slice(0, 10).forEach((prod, idx) => {
        const buyerVisitor = buyerUsers[idx % buyerUsers.length]
        demoPageViews.push({
          url: `/ads/${prod.slug}`,
          referrer: 'https://negobid.com/demo-seed-v5',
          ip: `103.21.58.${20 + idx}`,
          location: sampleHubs[idx % sampleHubs.length],
          device: idx % 3 === 0 ? 'Mobile' : 'Desktop',
          timeSpent: 42 + (idx % 5) * 19,
          userId: buyerVisitor?.id || null,
          createdAt: new Date(Date.now() - (idx % 7) * 20 * 3600 * 1000),
        })
        demoPageViews.push({
          url: `/seller/${prod.sellerKey}`,
          referrer: 'https://negobid.com/demo-seed-v5',
          ip: `49.36.112.${40 + idx}`,
          location: sampleHubs[(idx + 2) % sampleHubs.length],
          device: idx % 2 === 0 ? 'Desktop' : 'Mobile',
          timeSpent: 55 + (idx % 4) * 22,
          userId: idx % 2 === 0 ? buyerUsers[(idx + 1) % buyerUsers.length]?.id || null : null,
          createdAt: new Date(Date.now() - ((idx + 1) % 7) * 18 * 3600 * 1000),
        })
      })

      // Verified Sellers visiting demo Buyer Requirements (RFQs)
      RFQ_DEFINITIONS_SEED.forEach((rfq, idx) => {
        const primaryBidderKey = rfq.bids[0]?.sellerKey
        const sellerVisitor = primaryBidderKey ? sellerUsers[primaryBidderKey] : undefined
        demoPageViews.push({
          url: `/ads/${rfq.slug}`,
          referrer: 'https://negobid.com/demo-seed-v5',
          ip: `122.169.44.${60 + idx}`,
          location: sampleHubs[(idx + 1) % sampleHubs.length],
          device: idx % 4 === 0 ? 'Mobile' : 'Desktop',
          timeSpent: 68 + (idx % 5) * 18,
          userId: sellerVisitor?.id || null,
          createdAt: new Date(Date.now() - (idx % 6) * 16 * 3600 * 1000),
        })
      })

      if (demoPageViews.length > 0) {
        await prisma.pageView.createMany({ data: demoPageViews })
      }
    }

    await prisma.systemSetting.upsert({
      where: { key: SEED_MARKER_KEY },
      update: { value: new Date().toISOString() },
      create: { key: SEED_MARKER_KEY, value: new Date().toISOString() },
    })

    seedVerifiedInMemory = true
  } catch (err) {
    console.warn('[DemoMarketplaceSeed] Skipped or deferred:', (err as Error)?.message || err)
  }
}

export async function ensureMarketplaceDemoSeed(): Promise<void> {
  if (seedVerifiedInMemory) return
  if (!seedPromiseInFlight) {
    seedPromiseInFlight = runSeedOnce().finally(() => {
      seedPromiseInFlight = null
    })
  }
  await seedPromiseInFlight
}
