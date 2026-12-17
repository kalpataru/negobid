export type CategoryImageSource = 'builtin' | 'uploaded' | 'ai'

export interface CategoryLibraryImage {
    id: string
    url: string
    title: string
    category: string
    source: CategoryImageSource
    aiModel?: string
    prompt?: string
    isActive: boolean
    createdAt: string
    updatedAt?: string
}

export const AI_IMAGE_MODEL_OPTIONS = [
    {
        id: 'auto',
        label: 'Auto (Best Available — Gemini / OpenAI / FLUX.1 Schnell)',
        badge: 'Recommended',
        requiresKey: false,
    },
    {
        id: 'flux',
        label: 'FLUX.1 Schnell (Black Forest Labs — No Watermark, Keyless)',
        badge: 'Zero Watermark',
        requiresKey: false,
    },
    {
        id: 'flux-realism',
        label: 'FLUX.1 Studio Merged (8-Step High Detail — No Watermark)',
        badge: 'Zero Watermark',
        requiresKey: false,
    },
    {
        id: 'turbo',
        label: 'Stable Diffusion 3.5 Large Turbo (Stability AI — No Watermark)',
        badge: 'Fast',
        requiresKey: false,
    },
    {
        id: 'gemini-2.0-flash-exp-image-generation',
        label: 'Google Gemini Flash Image (Gemini 3.1 / 2.5 Native Image)',
        badge: 'Gemini Key',
        requiresKey: true,
    },
    {
        id: 'imagen-3.0-generate-002',
        label: 'Google Imagen (Imagen 4 / Imagen 3)',
        badge: 'Gemini Key',
        requiresKey: true,
    },
    {
        id: 'dall-e-3',
        label: 'OpenAI DALL-E 3 / GPT-Image-1',
        badge: 'OpenAI Key',
        requiresKey: true,
    },
] as const

export type AiImageModelId = (typeof AI_IMAGE_MODEL_OPTIONS)[number]['id'] | string

/**
 * Pure O(1) check whether an image URL comes from the shared Category Image Library
 * (built-in /images/categories/* assets, admin category library uploads, or admin AI category library images).
 * Shared category stock images are intentionally allowed across multiple user ads without triggering duplicate-photo blocks.
 */
export function isCategoryStockImageUrl(url?: string | null, extraLibraryUrls?: Set<string>): boolean {
    if (!url || typeof url !== 'string') return false
    const clean = url.trim()
    if (!clean) return false
    const lower = clean.toLowerCase()
    if (lower.startsWith('/images/categories/')) return true
    if (lower.includes('/myadsindia_category_library/')) return true
    if (lower.includes('/cat_lib_')) return true
    if (extraLibraryUrls && extraLibraryUrls.has(clean)) return true
    return false
}

const DEFAULT_CREATED_AT = '2026-01-01T00:00:00.000Z'

const BUILTIN_SPECS: Array<[string, string, string, string]> = [
    ['builtin-real-estate-1', '/images/categories/real-estate-1.svg', 'Residential Apartments & Villas', 'Real Estate'],
    ['builtin-real-estate-2', '/images/categories/real-estate-2.svg', 'Modern Home & Office Interior', 'Real Estate'],
    ['builtin-vehicles-1', '/images/categories/vehicles-1.svg', 'Executive Sedan & Hatchback', 'Vehicles'],
    ['builtin-vehicles-2', '/images/categories/vehicles-2.svg', 'SUV, Crossover & Family Car', 'Vehicles'],
    ['builtin-jobs-1', '/images/categories/jobs-1.svg', 'Full-Time & Office Openings', 'Jobs'],
    ['builtin-jobs-2', '/images/categories/jobs-2.svg', 'Remote, IT & Field Vacancies', 'Jobs'],
    ['builtin-bikes-and-scooters-1', '/images/categories/bikes-and-scooters-1.svg', 'Commuter & Sports Motorcycle', 'Bikes & Scooters'],
    ['builtin-bikes-and-scooters-2', '/images/categories/bikes-and-scooters-2.svg', 'Scooter & Electric EV Bike', 'Bikes & Scooters'],
    ['builtin-mobiles-1', '/images/categories/mobiles-1.svg', '5G Smartphone & Accessories', 'Mobiles'],
    ['builtin-mobiles-2', '/images/categories/mobiles-2.svg', 'Tablet, iPad & Smart Devices', 'Mobiles'],
    ['builtin-electronics-1', '/images/categories/electronics-1.svg', 'Laptop, PC & Workstation', 'Electronics'],
    ['builtin-electronics-2', '/images/categories/electronics-2.svg', 'Camera, Audio & Gaming Gear', 'Electronics'],
    ['builtin-home-appliances-1', '/images/categories/home-appliances-1.svg', 'Refrigerator & Washing Machine', 'Home Appliances'],
    ['builtin-home-appliances-2', '/images/categories/home-appliances-2.svg', 'Split AC, Smart TV & Kitchen', 'Home Appliances'],
    ['builtin-services-1', '/images/categories/services-1.svg', 'Home Repair, AC & Electrician', 'Services'],
    ['builtin-services-2', '/images/categories/services-2.svg', 'Packers, Cleaning & Consulting', 'Services'],
    ['builtin-fashion-1', '/images/categories/fashion-1.svg', 'Apparel, Ethnic & Formal Wear', 'Fashion'],
    ['builtin-fashion-2', '/images/categories/fashion-2.svg', 'Footwear, Bags & Lifestyle', 'Fashion'],
    ['builtin-furniture-1', '/images/categories/furniture-1.svg', 'Living Room Sofa & Lounge', 'Furniture'],
    ['builtin-furniture-2', '/images/categories/furniture-2.svg', 'Dining Set, Bed & Wardrobe', 'Furniture'],
    ['builtin-matrimony-1', '/images/categories/matrimony-1.svg', 'Bride & Groom Matrimonial Profile', 'Matrimony'],
    ['builtin-matrimony-2', '/images/categories/matrimony-2.svg', 'Traditional Wedding Matchmaking', 'Matrimony'],
    ['builtin-pets-1', '/images/categories/pets-1.svg', 'Companion Dogs, Cats & Birds', 'Pets'],
    ['builtin-pets-2', '/images/categories/pets-2.svg', 'Pet Supplies, Cage & Aquarium', 'Pets'],
    ['builtin-books-and-hobbies-1', '/images/categories/books-and-hobbies-1.svg', 'Academic, Exam & Fiction Books', 'Books & Hobbies'],
    ['builtin-books-and-hobbies-2', '/images/categories/books-and-hobbies-2.svg', 'Hobby, Art & Collector Gear', 'Books & Hobbies'],
    ['builtin-business-1', '/images/categories/business-1.svg', 'Shop, Franchise & Retail Setup', 'Business'],
    ['builtin-business-2', '/images/categories/business-2.svg', 'B2B Wholesale & Trade Supply', 'Business'],
    ['builtin-education-1', '/images/categories/education-1.svg', 'Degree, Diploma & Skill Courses', 'Education'],
    ['builtin-education-2', '/images/categories/education-2.svg', 'Competitive Exam & Institute', 'Education'],
    ['builtin-tutorial-and-classes-1', '/images/categories/tutorial-and-classes-1.svg', 'Home Tuition & Online Coaching', 'Tutorial & Classes'],
    ['builtin-tutorial-and-classes-2', '/images/categories/tutorial-and-classes-2.svg', 'Language, Coding & Music Classes', 'Tutorial & Classes'],
    ['builtin-sports-and-fitness-1', '/images/categories/sports-and-fitness-1.svg', 'Home Gym, Treadmill & Weights', 'Sports & Fitness'],
    ['builtin-sports-and-fitness-2', '/images/categories/sports-and-fitness-2.svg', 'Cricket, Badminton & Cycling', 'Sports & Fitness'],
    ['builtin-health-and-beauty-1', '/images/categories/health-and-beauty-1.svg', 'Skincare, Salon & Grooming', 'Health & Beauty'],
    ['builtin-health-and-beauty-2', '/images/categories/health-and-beauty-2.svg', 'Fitness Nutrition & Personal Care', 'Health & Beauty'],
    ['builtin-events-and-entertainment-1', '/images/categories/events-and-entertainment-1.svg', 'DJ, Sound, Lighting & Anchor', 'Events & Entertainment'],
    ['builtin-events-and-entertainment-2', '/images/categories/events-and-entertainment-2.svg', 'Photography & Stage Production', 'Events & Entertainment'],
    ['builtin-agriculture-and-farming-1', '/images/categories/agriculture-and-farming-1.svg', 'Tractor, Tiller & Farm Implements', 'Agriculture & Farming'],
    ['builtin-agriculture-and-farming-2', '/images/categories/agriculture-and-farming-2.svg', 'Seeds, Organic Produce & Dairy', 'Agriculture & Farming'],
    ['builtin-commercial-equipment-1', '/images/categories/commercial-equipment-1.svg', 'Restaurant, Cafe & Shop Machines', 'Commercial Equipment'],
    ['builtin-commercial-equipment-2', '/images/categories/commercial-equipment-2.svg', 'Billing, POS & Packaging Units', 'Commercial Equipment'],
    ['builtin-kids-and-toys-1', '/images/categories/kids-and-toys-1.svg', 'Educational Toys & Ride-Ons', 'Kids & Toys'],
    ['builtin-kids-and-toys-2', '/images/categories/kids-and-toys-2.svg', 'Baby Stroller, Crib & Nursery', 'Kids & Toys'],
    ['builtin-travel-and-tourism-1', '/images/categories/travel-and-tourism-1.svg', 'Holiday Packages & Tour Cab', 'Travel & Tourism'],
    ['builtin-travel-and-tourism-2', '/images/categories/travel-and-tourism-2.svg', 'Hotel Stay, Trek & Pilgrimage', 'Travel & Tourism'],
    ['builtin-fashion-accessories-and-jewelry-1', '/images/categories/fashion-accessories-and-jewelry-1.svg', 'Watches, Fine & Imitation Jewelry', 'Fashion Accessories & Jewelry'],
    ['builtin-fashion-accessories-and-jewelry-2', '/images/categories/fashion-accessories-and-jewelry-2.svg', 'Handbags, Sunglasses & Wallets', 'Fashion Accessories & Jewelry'],
    ['builtin-musical-instruments-1', '/images/categories/musical-instruments-1.svg', 'Acoustic Guitar, Keyboard & Drums', 'Musical Instruments'],
    ['builtin-musical-instruments-2', '/images/categories/musical-instruments-2.svg', 'Harmonium, Tabla & Pro Audio', 'Musical Instruments'],
    ['builtin-art-antiques-and-collectibles-1', '/images/categories/art-antiques-and-collectibles-1.svg', 'Original Paintings & Wall Decor', 'Art, Antiques & Collectibles'],
    ['builtin-art-antiques-and-collectibles-2', '/images/categories/art-antiques-and-collectibles-2.svg', 'Vintage Coins, Brass & Curios', 'Art, Antiques & Collectibles'],
    ['builtin-industrial-and-heavy-machinery-1', '/images/categories/industrial-and-heavy-machinery-1.svg', 'CNC, Lathe & Factory Machinery', 'Industrial & Heavy Machinery'],
    ['builtin-industrial-and-heavy-machinery-2', '/images/categories/industrial-and-heavy-machinery-2.svg', 'Generator, Compressor & Crane', 'Industrial & Heavy Machinery'],
    ['builtin-food-catering-and-produce-1', '/images/categories/food-catering-and-produce-1.svg', 'Event Catering & Tiffin Service', 'Food, Catering & Produce'],
    ['builtin-food-catering-and-produce-2', '/images/categories/food-catering-and-produce-2.svg', 'Homemade Snacks, Spices & Honey', 'Food, Catering & Produce'],
    ['builtin-solar-and-energy-equipment-1', '/images/categories/solar-and-energy-equipment-1.svg', 'Rooftop Solar Panels & Inverter', 'Solar & Energy Equipment'],
    ['builtin-solar-and-energy-equipment-2', '/images/categories/solar-and-energy-equipment-2.svg', 'Lithium Battery & UPS Backup', 'Solar & Energy Equipment'],
    ['builtin-commercial-and-office-furniture-1', '/images/categories/commercial-and-office-furniture-1.svg', 'Ergonomic Chairs & Workstations', 'Commercial & Office Furniture'],
    ['builtin-commercial-and-office-furniture-2', '/images/categories/commercial-and-office-furniture-2.svg', 'Conference Table & Storage Racks', 'Commercial & Office Furniture'],
    ['builtin-medical-and-healthcare-equipment-1', '/images/categories/medical-and-healthcare-equipment-1.svg', 'Hospital Bed, Wheelchair & Oxygen', 'Medical & Healthcare Equipment'],
    ['builtin-medical-and-healthcare-equipment-2', '/images/categories/medical-and-healthcare-equipment-2.svg', 'Clinic Diagnostic & Lab Devices', 'Medical & Healthcare Equipment'],
    ['builtin-construction-materials-and-tools-1', '/images/categories/construction-materials-and-tools-1.svg', 'Power Tools, Tiles & Steel', 'Construction Materials & Tools'],
    ['builtin-construction-materials-and-tools-2', '/images/categories/construction-materials-and-tools-2.svg', 'Scaffolding, Mixer & Hardware', 'Construction Materials & Tools'],
    ['builtin-automobile-spare-parts-and-accessories-1', '/images/categories/automobile-spare-parts-and-accessories-1.svg', 'Alloy Wheels, Tyres & Batteries', 'Automobile Spare Parts & Accessories'],
    ['builtin-automobile-spare-parts-and-accessories-2', '/images/categories/automobile-spare-parts-and-accessories-2.svg', 'Car Audio, Seat Covers & Lights', 'Automobile Spare Parts & Accessories'],
    ['builtin-it-services-and-web-development-1', '/images/categories/it-services-and-web-development-1.svg', 'Website, Mobile App & E-Commerce', 'IT Services & Web Development'],
    ['builtin-it-services-and-web-development-2', '/images/categories/it-services-and-web-development-2.svg', 'SEO, Cloud Hosting & ERP Setup', 'IT Services & Web Development'],
    ['builtin-event-planning-and-venue-rental-1', '/images/categories/event-planning-and-venue-rental-1.svg', 'Banquet Hall, Lawn & Mandap', 'Event Planning & Venue Rental'],
    ['builtin-event-planning-and-venue-rental-2', '/images/categories/event-planning-and-venue-rental-2.svg', 'Wedding Decor & Event Management', 'Event Planning & Venue Rental'],
    ['builtin-security-surveillance-and-cctv-1', '/images/categories/security-surveillance-and-cctv-1.svg', 'HD CCTV Cameras & DVR Kit', 'Security, Surveillance & CCTV'],
    ['builtin-security-surveillance-and-cctv-2', '/images/categories/security-surveillance-and-cctv-2.svg', 'Biometric Lock, Alarm & Intercom', 'Security, Surveillance & CCTV'],
    ['builtin-pg-hostels-1', '/images/categories/real-estate-1.svg', 'Furnished PG & Co-Living Rooms', 'PG, Hostels & Co-Living'],
    ['builtin-pg-hostels-2', '/images/categories/real-estate-2.svg', 'Student Hostel & Shared Accommodation', 'PG, Hostels & Co-Living'],
    ['builtin-computers-laptops-1', '/images/categories/electronics-1.svg', 'Laptops, MacBooks & Gaming PCs', 'Computers, Laptops & Peripherals'],
    ['builtin-computers-laptops-2', '/images/categories/electronics-2.svg', 'Monitors, Printers & Peripherals', 'Computers, Laptops & Peripherals'],
    ['builtin-commercial-vehicles-1', '/images/categories/vehicles-2.svg', 'Mini Trucks, Pickups & Goods Carriers', 'Commercial Vehicles, Autos & Tractors'],
    ['builtin-commercial-vehicles-2', '/images/categories/agriculture-and-farming-1.svg', 'Autos, Buses & Tractors', 'Commercial Vehicles, Autos & Tractors'],
    ['builtin-home-repair-1', '/images/categories/services-1.svg', 'AC Repair, Electrician & Plumber', 'Home Repair, Cleaning & Pest Control'],
    ['builtin-home-repair-2', '/images/categories/services-2.svg', 'Deep Cleaning, Painting & Pest Control', 'Home Repair, Cleaning & Pest Control'],
    ['builtin-packers-movers-1', '/images/categories/services-2.svg', 'House Shifting & Packers Movers', 'Packers, Movers & Transport'],
    ['builtin-packers-movers-2', '/images/categories/vehicles-2.svg', 'Tempo Rental & Vehicle Transport', 'Packers, Movers & Transport'],
    ['builtin-freelance-design-1', '/images/categories/it-services-and-web-development-1.svg', 'Graphic Design, Video & Social Media', 'Freelance, Digital Marketing & Design'],
    ['builtin-freelance-design-2', '/images/categories/it-services-and-web-development-2.svg', 'GST, Accounting & Business Consulting', 'Freelance, Digital Marketing & Design'],
    ['builtin-baby-care-1', '/images/categories/kids-and-toys-2.svg', 'Baby Strollers, Cribs & Car Seats', 'Baby Care, Maternity & School Supplies'],
    ['builtin-baby-care-2', '/images/categories/kids-and-toys-1.svg', 'Nursery & School Essentials', 'Baby Care, Maternity & School Supplies'],
    ['builtin-b2b-wholesale-1', '/images/categories/industrial-and-heavy-machinery-1.svg', 'Small Manufacturing & Packaging Machines', 'Machinery, B2B Wholesale & Raw Materials'],
    ['builtin-b2b-wholesale-2', '/images/categories/business-2.svg', 'B2B Wholesale Stock & Raw Materials', 'Machinery, B2B Wholesale & Raw Materials'],
    ['builtin-other-1', '/images/categories/other-1.svg', 'Featured Marketplace Listing', 'Other'],
    ['builtin-other-2', '/images/categories/other-2.svg', 'General Merchandise & Offers', 'Other'],
]

export const DEFAULT_CATEGORY_IMAGES: CategoryLibraryImage[] = BUILTIN_SPECS.map(
    ([id, url, title, category]) => ({
        id,
        url,
        title,
        category,
        source: 'builtin',
        isActive: true,
        createdAt: DEFAULT_CREATED_AT,
    })
)
