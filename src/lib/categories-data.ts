export interface CategoryMeta {
    name: string
    icon: string
    color: string
    description: string
    seoTitle: string
    seoDescription: string
    longDescription: string
    subcategories: string[]
    relatedCategories: string[]
}

export const CATEGORIES_DATA: CategoryMeta[] = [
    {
        name: 'Packaging, Printing & Branding',
        icon: '📦',
        color: '#2563eb',
        description: 'Corrugated boxes, pouches, labels, custom printing & packaging supplies',
        seoTitle: 'Packaging & Custom Printing Suppliers & RFQs | NegoBid',
        seoDescription: 'Source corrugated boxes, pouches, labels, mono cartons, and commercial printing or bid on live packaging RFQs across India on NegoBid.',
        longDescription: 'Connect directly with packaging manufacturers, box makers, label printers, and flexible pouch suppliers—or post bulk packaging requirements for competitive bids.',
        subcategories: [
            'Corrugated Boxes & Cartons',
            'Stand-Up Pouches & Flexible Packaging',
            'Product Labels, Stickers & Barcodes',
            'Custom Branded Bags & Mailers',
            'Food Grade Containers & Disposables',
            'Brochures, Catalogs & Commercial Print',
        ],
        relatedCategories: ['Industrial, Machinery & Raw Materials', 'Wholesale, Apparel & FMCG', 'Business'],
    },
    {
        name: 'Industrial, Machinery & Raw Materials',
        icon: '🏭',
        color: '#0f766e',
        description: 'Manufacturing equipment, metals, chemicals, electricals & factory supplies',
        seoTitle: 'Industrial Machinery, Raw Materials & Manufacturers | NegoBid',
        seoDescription: 'Post industrial procurement requirements or list your manufacturing unit, machinery, raw materials, and B2B supplies on NegoBid.',
        longDescription: 'Direct B2B sourcing for industrial machinery, fabrication, steel/metals, plastics, polymers, electrical panels, safety gear, and contract manufacturing.',
        subcategories: [
            'Contract & Custom Manufacturing',
            'Industrial Machinery & Spare Parts',
            'Metals, Steel, Pipes & Fabrication',
            'Plastics, Polymers & Packaging Raw Material',
            'Electricals, Solar & Automation',
            'Safety Equipment & Industrial Tools',
        ],
        relatedCategories: ['Packaging, Printing & Branding', 'Construction Materials & Tools', 'Business'],
    },
    {
        name: 'Wholesale, Apparel & FMCG',
        icon: '🧥',
        color: '#7c3aed',
        description: 'Bulk garments, textiles, corporate merchandise, groceries & wholesale trade',
        seoTitle: 'Wholesale Suppliers, Bulk Apparel & FMCG Trade | NegoBid',
        seoDescription: 'Negotiate bulk prices with garment manufacturers, textile mills, corporate gifting suppliers, and FMCG wholesalers on NegoBid.',
        longDescription: 'Source wholesale apparel, cotton fabrics, corporate uniforms, promotional merchandise, footwear, and bulk FMCG directly from verified manufacturers and distributors.',
        subcategories: [
            'Bulk T-Shirts, Uniforms & Garments',
            'Fabrics, Yarn & Textile Mills',
            'Corporate Gifting & Promotional Items',
            'FMCG, Spices, Dry Fruits & Agro Bulk',
            'Footwear, Bags & Fashion Wholesale',
            'Electronics & Mobile Accessories Bulk',
        ],
        relatedCategories: ['Packaging, Printing & Branding', 'Fashion', 'Agriculture & Farming'],
    },
    {
        name: 'B2B Services, IT & Agencies',
        icon: '💻',
        color: '#ea580c',
        description: 'Software/web development, digital marketing, CA/GST, logistics & B2B agencies',
        seoTitle: 'B2B Services, IT Agencies, Logistics & Compliance Quotes | NegoBid',
        seoDescription: 'Post your software, marketing, legal/GST, or B2B logistics project requirement and compare agency bids side-by-side on NegoBid.',
        longDescription: 'Hire verified software agencies, web/mobile developers, performance marketers, CA/compliance firms, interior contractors, and B2B cargo partners via transparent bidding.',
        subcategories: [
            'Web, Ecommerce & Mobile App Development',
            'Digital Marketing, SEO & Branding Agencies',
            'CA, GST, Trademark & Legal Compliance',
            'B2B Cargo, Freight & Warehousing',
            'Commercial Interior & Turnkey Contractors',
            'Staffing, HR & Payroll Outsourcing',
        ],
        relatedCategories: ['Services', 'Business', 'Jobs'],
    },
    {
        name: 'Real Estate',
        icon: '🏠',
        color: '#f97316',
        description: 'Flats, apartments, houses, plots & commercial properties',
        seoTitle: 'Real Estate Classifieds in India – Buy, Sell & Rent Property | NegoBid',
        seoDescription: 'Browse residential and commercial properties across India on NegoBid. Find apartments for rent, independent houses for sale, plots, PG accommodations, and office spaces.',
        longDescription: 'Explore apartments, independent houses, residential plots, commercial shops, office spaces, and PG accommodations listed directly by property owners and local agents across India.',
        subcategories: [
            'Flats & Apartments for Rent',
            'Flats & Apartments for Sale',
            'House Rent (Independent / Portion)',
            'Independent Houses & Villas for Sale',
            'Plots, NA Land & Agricultural Land',
            'Office Space for Rent & Buy',
            'Shops, Showrooms & Godowns',
            'PG, Hostels & Room Sharing',
            'Farmhouses & Holiday Homes',
            'Builder Floors & Duplex Homes',
        ],
        relatedCategories: ['Furniture', 'Home Appliances', 'Construction Materials & Tools', 'Services', 'Commercial & Office Furniture'],
    },
    {
        name: 'Vehicles',
        icon: '🚗',
        color: '#3b82f6',
        description: 'Cars, commercial vehicles & auto accessories',
        seoTitle: 'Used Cars & Vehicles for Sale in India – Auto Classifieds | NegoBid',
        seoDescription: 'Buy and sell used cars, SUVs, hatchbacks, sedans, and commercial vehicles in India on NegoBid. Compare prices, check vehicle details, and contact owners directly.',
        longDescription: 'Find pre-owned hatchbacks, sedans, SUVs, electric vehicles, tempos, trucks, and commercial transport vehicles from individual owners and local dealers across India.',
        subcategories: [
            'Used Hatchbacks & City Cars',
            'Used Sedans',
            'SUVs, MUVs & Off-Roaders',
            'Electric & Hybrid Cars (EV)',
            'Luxury & Premium Cars',
            'CNG & Commercial Cab Cars',
            'Pickup Trucks & Light Commercial',
            'Tempo Travellers, Vans & Buses',
        ],
        relatedCategories: ['Bikes & Scooters', 'Automobile Spare Parts & Accessories', 'Commercial Equipment', 'Services'],
    },
    {
        name: 'Jobs',
        icon: '💼',
        color: '#8b5cf6',
        description: 'Full-time, part-time & work-from-home vacancies',
        seoTitle: 'Jobs in India – Full-Time, Part-Time & Local Job Openings | NegoBid',
        seoDescription: 'Search latest local job vacancies across India or post free job openings on NegoBid. Find full-time, part-time, fresher, delivery, sales, IT, and office jobs.',
        longDescription: 'Discover job openings for freshers and experienced professionals including sales, back-office, accounting, IT/software, customer support, field delivery, teaching, and technical roles.',
        subcategories: [
            'Full-Time Office & Admin Jobs',
            'Sales, BDE & Field Marketing',
            'IT, Software & Tech Roles',
            'Accountant, Tally & Finance',
            'Customer Support, BPO & Telecaller',
            'Part-Time, Work-From-Home & Internships',
            'Delivery Executive, Driver & Logistics',
            'Teacher, Faculty & Trainer',
            'Hotel, Retail, Cook & Receptionist',
            'Technician, Electrician & Skilled Trade',
        ],
        relatedCategories: ['Services', 'IT Services & Web Development', 'Education', 'Business'],
    },
    {
        name: 'Bikes & Scooters',
        icon: '🏍️',
        color: '#ef4444',
        description: 'Motorcycles, scooters, electric bikes & bicycles',
        seoTitle: 'Used Bikes & Scooters for Sale in India – Two-Wheeler Classifieds | NegoBid',
        seoDescription: 'Discover second-hand motorcycles, scooters, electric two-wheelers, and bicycles on NegoBid. Connect directly with local sellers across Indian cities.',
        longDescription: 'Browse commuter motorcycles, cruisers, sports bikes, gearless scooters, electric scooters, and bicycles available for local inspection and direct purchase.',
        subcategories: [
            'Commuter Motorcycles (100cc–150cc)',
            'Cruiser & Touring Bikes (Royal Enfield, Jawa)',
            'Sports & Performance Bikes',
            'Petrol Scooters & Scooty (Activa, Jupiter)',
            'Electric Scooters & EV Bikes',
            'Geared & MTB Bicycles',
            'Kids Cycles & E-Cycles',
        ],
        relatedCategories: ['Vehicles', 'Automobile Spare Parts & Accessories', 'Sports & Fitness', 'Electronics'],
    },
    {
        name: 'Mobiles',
        icon: '📱',
        color: '#10b981',
        description: 'Smartphones, tablets & mobile accessories',
        seoTitle: 'Buy & Sell Used Mobile Phones in India – Smartphones & Tablets | NegoBid',
        seoDescription: 'Post free ads or buy pre-owned smartphones, iPhones, Android phones, tablets, smartwatches, and mobile accessories near you on NegoBid.',
        longDescription: 'Compare deals on new and pre-owned Android smartphones, iPhones, iPads, tablets, smartwatches, chargers, earphones, and mobile accessories in your city.',
        subcategories: [
            '5G Android Smartphones',
            'Apple iPhones (Pre-Owned & Sealed)',
            'Budget & Feature Phones',
            'iPads & Android Tablets',
            'Smartwatches & Fitness Bands',
            'TWS Earbuds, Neckbands & Chargers',
            'Power Banks, Cases & Mobile Accessories',
        ],
        relatedCategories: ['Electronics', 'Home Appliances', 'IT Services & Web Development', 'Books & Hobbies'],
    },
    {
        name: 'Electronics',
        icon: '💻',
        color: '#06b6d4',
        description: 'Laptops, computers, TVs, audio & cameras',
        seoTitle: 'Buy & Sell Used Electronics, Laptops & Cameras in India | NegoBid',
        seoDescription: 'Shop pre-owned laptops, desktop computers, monitors, DSLR cameras, gaming consoles, and audio systems on NegoBid. Post your electronics ad for free.',
        longDescription: 'Browse laptops, desktop PCs, monitors, printers, DSLR and mirrorless cameras, gaming consoles, speakers, and computer peripherals from sellers near you.',
        subcategories: [
            'Laptops, MacBooks & Ultrabooks',
            'Desktop PCs, Gaming Rigs & Monitors',
            'DSLR, Mirrorless Cameras & Lenses',
            'PlayStation, Xbox & Gaming Consoles',
            'Bluetooth Speakers, Soundbars & Headphones',
            'Printers, Projectors & Office Tech',
            'Wi-Fi Routers, SSDs & Computer Parts',
            'Drones, Gimbals & Creator Gear',
        ],
        relatedCategories: ['Mobiles', 'Home Appliances', 'Security, Surveillance & CCTV', 'Musical Instruments'],
    },
    {
        name: 'Home Appliances',
        icon: '📺',
        color: '#ec4899',
        description: 'Refrigerators, washing machines, ACs & kitchen gear',
        seoTitle: 'Home Appliances for Sale in India – ACs, Fridges & Washing Machines | NegoBid',
        seoDescription: 'Buy and sell used or new refrigerators, washing machines, air conditioners, Smart TVs, microwaves, and water purifiers locally on NegoBid.',
        longDescription: 'Find affordable air conditioners, refrigerators, washing machines, LED TVs, microwave ovens, water purifiers, geysers, and kitchen appliances in your locality.',
        subcategories: [
            'Split & Window Air Conditioners (AC)',
            'Air Coolers & Tower Fans',
            'Single & Double Door Refrigerators',
            'Front-Load & Top-Load Washing Machines',
            'Smart LED / 4K Televisions',
            'Microwave Ovens, OTGs & Chimneys',
            'RO Water Purifiers & Geysers',
            'Inverters, Stabilizers & Vacuum Cleaners',
        ],
        relatedCategories: ['Furniture', 'Electronics', 'Real Estate', 'Solar & Energy Equipment'],
    },
    {
        name: 'Services',
        icon: '🛠️',
        color: '#14b8a6',
        description: 'Home repair, cleaning, shifting & professional help',
        seoTitle: 'Local Services in India – Home Repair, Packers & Professional Help | NegoBid',
        seoDescription: 'Find trusted local service providers across India on NegoBid. Connect with electricians, plumbers, AC technicians, packers and movers, cleaners, and consultants.',
        longDescription: 'Connect with local technicians and service professionals for appliance repair, plumbing, electrical work, house shifting, deep cleaning, painting, pest control, and tax consulting.',
        subcategories: [
            'AC, Fridge & Appliance Repair',
            'Packers, Movers & Local Shifting',
            'Electrician, Plumber & Carpenter',
            'Deep Home Cleaning & Pest Control',
            'House Painting, Waterproofing & Civil',
            'CA, GST, Tax & Legal Documentation',
            'Interior Design & Modular Kitchen',
            'Driver, Maid, Cook & Elder Care',
        ],
        relatedCategories: ['IT Services & Web Development', 'Event Planning & Venue Rental', 'Tutorial & Classes', 'Jobs'],
    },
    {
        name: 'Fashion',
        icon: '👕',
        color: '#f43f5e',
        description: 'Men, women & kids apparel, footwear & clothing',
        seoTitle: 'Fashion & Apparel Classifieds in India – Clothing, Ethnic Wear & Footwear | NegoBid',
        seoDescription: 'Buy and sell men, women, and kids clothing, ethnic wear, bridal lehengas, sarees, jackets, and footwear across India on NegoBid.',
        longDescription: 'Browse designer ethnic wear, sarees, menswear, western outfits, footwear, winter wear, and boutique collections from local sellers and independent stores.',
        subcategories: ['Women Ethnic & Western Wear', 'Men Clothing & Formal Wear', 'Footwear & Sneakers', 'Bridal & Festive Outfits', 'Kids Apparel'],
        relatedCategories: ['Fashion Accessories & Jewelry', 'Health & Beauty', 'Kids & Toys', 'Events & Entertainment'],
    },
    {
        name: 'Furniture',
        icon: '🛋️',
        color: '#f59e0b',
        description: 'Sofas, beds, dining sets, wardrobes & decor',
        seoTitle: 'Used & New Furniture for Sale in India – Sofas, Beds & Dining Sets | NegoBid',
        seoDescription: 'Discover second-hand and new home furniture on NegoBid. Buy or sell sofa sets, double beds, mattresses, dining tables, wardrobes, and study desks locally.',
        longDescription: 'Furnish your home or find buyers for your sofa sets, wooden beds, wardrobes, dining tables, dressing tables, bookshelves, and home decor items.',
        subcategories: [
            'Sofa Sets, Recliners & Diwans',
            'King, Queen & Single Beds',
            'Orthopedic & Foam Mattresses',
            'Dining Tables & Chair Sets',
            'Wooden & Steel Wardrobes / Almirahs',
            'Study Desks, Computer Tables & Chairs',
            'TV Units, Shoe Racks & Bookshelves',
            'Dressing Tables & Balcony Furniture',
        ],
        relatedCategories: ['Commercial & Office Furniture', 'Home Appliances', 'Real Estate', 'Art, Antiques & Collectibles'],
    },
    {
        name: 'Matrimony',
        icon: '💍',
        color: '#e11d48',
        description: 'Matchmaking, bride & groom matchmaking profiles',
        seoTitle: 'Matrimonial Classifieds in India – Bride & Groom Matchmaking Ads | NegoBid',
        seoDescription: 'Browse and post free matrimonial classified ads on NegoBid. Connect with genuine families seeking bride and groom alliances across communities and professions in India.',
        longDescription: 'Publish and explore family-posted matrimonial introductions for brides and grooms across Indian states, languages, professions, and communities.',
        subcategories: ['Bride Wanted (Groom Profiles)', 'Groom Wanted (Bride Profiles)', 'Professional & IT Matches', 'Govt & PSU Matches', 'Community Matchmaking'],
        relatedCategories: ['Event Planning & Venue Rental', 'Fashion Accessories & Jewelry', 'Events & Entertainment', 'Travel & Tourism'],
    },
    {
        name: 'Pets',
        icon: '🐶',
        color: '#d97706',
        description: 'Dogs, cats, birds, aquarium fish & pet care',
        seoTitle: 'Pets & Pet Care Classifieds in India – Adoption, Accessories & Supplies | NegoBid',
        seoDescription: 'Explore pet adoption listings, pet food, aquariums, cages, grooming services, and pet accessories across India on NegoBid.',
        longDescription: 'Find loving homes for pets, or browse aquarium setups, pet beds, cages, nutritious pet food, and local veterinary or grooming services.',
        subcategories: ['Dogs & Puppies', 'Cats & Kittens', 'Aquarium Fish & Tanks', 'Pet Food & Accessories', 'Pet Grooming & Boarding'],
        relatedCategories: ['Agriculture & Farming', 'Services', 'Books & Hobbies', 'Sports & Fitness'],
    },
    {
        name: 'Books & Hobbies',
        icon: '📖',
        color: '#a855f7',
        description: 'Books, textbooks, art, craft & hobbies',
        seoTitle: 'Used Books, Textbooks & Hobby Items in India | NegoBid',
        seoDescription: 'Buy, sell, or exchange academic textbooks, competitive exam books, novels, board games, and craft supplies near you on NegoBid.',
        longDescription: 'Save on engineering, medical, UPSC/JEE exam preparation books, school textbooks, fiction novels, board games, philately, and hobby supplies.',
        subcategories: ['Competitive Exam & Academic Books', 'Novels & Literature', 'Art & Craft Supplies', 'Board Games & Puzzles', 'Collectibles'],
        relatedCategories: ['Education', 'Tutorial & Classes', 'Musical Instruments', 'Art, Antiques & Collectibles'],
    },
    {
        name: 'Business',
        icon: '🏢',
        color: '#0284c7',
        description: 'Businesses for sale, franchises & office space',
        seoTitle: 'Business Opportunities, Franchises & B2B Classifieds in India | NegoBid',
        seoDescription: 'Explore running businesses for sale, distributorships, franchise opportunities, wholesale supplies, and B2B partnerships across India on NegoBid.',
        longDescription: 'Connect with entrepreneurs, distributors, wholesalers, and franchise owners for B2B trade, retail store takeovers, and commercial partnerships.',
        subcategories: [
            'Restaurants, Cafes & Hotels',
            'Running Businesses & Shops',
            'Franchise & Distributorship',
            'Wholesale & B2B Supplies',
        ],
        relatedCategories: ['Commercial Equipment', 'Commercial & Office Furniture', 'Industrial & Heavy Machinery', 'Real Estate'],
    },
    {
        name: 'Education',
        icon: '📚',
        color: '#6366f1',
        description: 'Tuition classes, coaching, courses & training',
        seoTitle: 'Education, Coaching Institutes & Skill Courses in India | NegoBid',
        seoDescription: 'Discover coaching institutes, professional certification courses, spoken English classes, computer training, and competitive exam prep on NegoBid.',
        longDescription: 'Browse academic coaching programs, IT certification courses, language learning centers, vocational diplomas, and competitive exam preparation batches.',
        subcategories: ['Competitive Exam Coaching', 'Computer & Coding Courses', 'Spoken English & Languages', 'Vocational & Skill Training'],
        relatedCategories: ['Tutorial & Classes', 'Books & Hobbies', 'Jobs', 'IT Services & Web Development'],
    },
    {
        name: 'Tutorial & Classes',
        icon: '🎓',
        color: '#8b5cf6',
        description: 'Home tutors, online tuition, exam coaching & subject classes',
        seoTitle: 'Home Tutors, Private Tuition & Online Classes in India | NegoBid',
        seoDescription: 'Find experienced home tutors, 1-on-1 online tuition teachers, and subject coaching for CBSE, ICSE, State Boards, JEE, and NEET on NegoBid.',
        longDescription: 'Connect with verified private home tutors and coaching faculty for school academics (Class 1–12), Mathematics, Science, Commerce, music, and board exam preparation.',
        subcategories: ['Home Tutors (1-on-1)', 'Online Live Tuition', 'Class 9–12 Board Coaching', 'JEE & NEET Foundation', 'Music, Dance & Arts Classes'],
        relatedCategories: ['Education', 'Books & Hobbies', 'Musical Instruments', 'Kids & Toys'],
    },
    {
        name: 'Sports & Fitness',
        icon: '🏋️',
        color: '#10b981',
        description: 'Gym equipment, sports gear & fitness accessories',
        seoTitle: 'Sports Gear & Gym Equipment for Sale in India | NegoBid',
        seoDescription: 'Buy and sell treadmills, dumbbells, home gym setups, cricket kits, football gear, badminton rackets, and outdoor equipment on NegoBid.',
        longDescription: 'Shop new and pre-owned treadmills, exercise bikes, weight plates, cricket bats, badminton rackets, camping tents, and fitness equipment locally.',
        subcategories: ['Treadmills & Cardio Machines', 'Dumbbells & Home Gym Weights', 'Cricket, Football & Team Sports', 'Badminton & Racket Sports', 'Outdoor & Camping Gear'],
        relatedCategories: ['Bikes & Scooters', 'Health & Beauty', 'Books & Hobbies', 'Kids & Toys'],
    },
    {
        name: 'Health & Beauty',
        icon: '💅',
        color: '#ec4899',
        description: 'Cosmetics, skincare, salon services & wellness',
        seoTitle: 'Health, Wellness & Beauty Products & Salon Classifieds | NegoBid',
        seoDescription: 'Explore beauty care equipment, salon furniture, bridal makeup artists, skincare products, and wellness services across India on NegoBid.',
        longDescription: 'Discover salon and parlour equipment, professional makeup artists, personal grooming appliances, ayurvedic wellness products, and fitness nutrition.',
        subcategories: ['Bridal Makeup & Salon Services', 'Salon Chairs & Parlour Equipment', 'Grooming & Styling Appliances', 'Skincare & Wellness'],
        relatedCategories: ['Fashion', 'Fashion Accessories & Jewelry', 'Medical & Healthcare Equipment', 'Services'],
    },
    {
        name: 'Events & Entertainment',
        icon: '🎟️',
        color: '#f59e0b',
        description: 'Tickets, passes, party organizers & shows',
        seoTitle: 'Events, Live Shows & Entertainment Services in India | NegoBid',
        seoDescription: 'Find event entertainment, DJ sound systems, live bands, anchors, photographers, and cultural event listings across India on NegoBid.',
        longDescription: 'Book or advertise live music bands, DJs, wedding photographers, stage lighting, anchors, and local entertainment events in your city.',
        subcategories: ['Event Photographers & Videographers', 'DJ, Sound & Lighting', 'Live Bands & Performers', 'Party & Event Supplies'],
        relatedCategories: ['Event Planning & Venue Rental', 'Food, Catering & Produce', 'Musical Instruments', 'Services'],
    },
    {
        name: 'Agriculture & Farming',
        icon: '🚜',
        color: '#16a34a',
        description: 'Tractors, seeds, farming tools & organic produce',
        seoTitle: 'Agriculture Equipment, Tractors & Farming Classifieds in India | NegoBid',
        seoDescription: 'Buy and sell used tractors, power tillers, irrigation pumps, quality seeds, fertilizers, and farm produce directly from farmers and dealers on NegoBid.',
        longDescription: 'Connect farmers, agri-dealers, and buyers for tractors, harvesters, drip irrigation systems, dairy equipment, seeds, and fresh organic farm produce.',
        subcategories: ['Tractors & Power Tillers', 'Harvesters & Farm Implements', 'Water Pumps & Irrigation', 'Seeds, Plants & Nursery', 'Organic Farm Produce'],
        relatedCategories: ['Industrial & Heavy Machinery', 'Solar & Energy Equipment', 'Food, Catering & Produce', 'Vehicles'],
    },
    {
        name: 'Commercial Equipment',
        icon: '🏗️',
        color: '#ea580c',
        description: 'Industrial machinery, generators & tools',
        seoTitle: 'Commercial Equipment, Restaurant Gear & Generators for Sale | NegoBid',
        seoDescription: 'Browse commercial kitchen equipment, silent diesel generators, retail display counters, billing machines, and workshop tools across India on NegoBid.',
        longDescription: 'Source commercial kitchen appliances, deep freezers, silent generators, POS billing systems, supermarket racks, and workshop equipment.',
        subcategories: ['Commercial Kitchen & Bakery Gear', 'Diesel Generators & UPS', 'Retail Racks & Display Counters', 'Workshop & Power Tools'],
        relatedCategories: ['Industrial & Heavy Machinery', 'Commercial & Office Furniture', 'Business', 'Solar & Energy Equipment'],
    },
    {
        name: 'Kids & Toys',
        icon: '🧸',
        color: '#db2777',
        description: 'Toys, strollers, baby care & kids items',
        seoTitle: 'Kids Toys, Baby Strollers & Nursery Items for Sale in India | NegoBid',
        seoDescription: 'Buy and sell gently used or new baby strollers, prams, cribs, car seats, battery ride-on cars, educational toys, and kids cycles on NegoBid.',
        longDescription: 'Find affordable baby strollers, wooden cribs, walkers, battery-operated ride-on cars, LEGO sets, educational games, and kids bicycles near you.',
        subcategories: ['Baby Strollers, Prams & Car Seats', 'Cribs, Cots & Nursery Furniture', 'Educational & Action Toys', 'Battery Ride-On Cars & Kids Cycles'],
        relatedCategories: ['Fashion', 'Books & Hobbies', 'Sports & Fitness', 'Furniture'],
    },
    {
        name: 'Travel & Tourism',
        icon: '✈️',
        color: '#2563eb',
        description: 'Tour packages, hotels, cab services & rentals',
        seoTitle: 'Travel Packages, Cab Rentals & Homestays in India | NegoBid',
        seoDescription: 'Explore domestic and international tour packages, outstation cab rentals, tempo travellers, homestays, and pilgrimage tours across India on NegoBid.',
        longDescription: 'Connect with local tour operators, tempo traveller and cab rental providers, homestays, resort bookings, and holiday package specialists.',
        subcategories: ['Holiday & Pilgrimage Tour Packages', 'Outstation Cab & Tempo Traveller Rental', 'Homestays, Resorts & Hotels', 'Self-Drive & Bike Rentals'],
        relatedCategories: ['Vehicles', 'Services', 'Events & Entertainment', 'Event Planning & Venue Rental'],
    },
    {
        name: 'Fashion Accessories & Jewelry',
        icon: '💎',
        color: '#e11d48',
        description: 'Watches, bags, sunglasses & fine jewelry',
        seoTitle: 'Watches, Handbags & Fashion Accessories in India | NegoBid',
        seoDescription: 'Buy and sell wristwatches, handbags, wallets, sunglasses, artificial and bridal jewelry, and luggage bags on NegoBid.',
        longDescription: 'Browse analog and luxury wristwatches, leather handbags, travel luggage, sunglasses, imitation and silver jewelry, and bridal accessories.',
        subcategories: ['Wristwatches', 'Handbags, Backpacks & Luggage', 'Imitation & Bridal Jewelry', 'Sunglasses & Belts'],
        relatedCategories: ['Fashion', 'Health & Beauty', 'Art, Antiques & Collectibles', 'Matrimony'],
    },
    {
        name: 'Musical Instruments',
        icon: '🎸',
        color: '#7c3aed',
        description: 'Guitars, keyboards, drums & audio equipment',
        seoTitle: 'Used & New Musical Instruments for Sale in India | NegoBid',
        seoDescription: 'Buy and sell acoustic guitars, electric guitars, keyboards, digital pianos, drums, tabla, harmonium, and studio recording gear on NegoBid.',
        longDescription: 'Find acoustic and electric guitars, synthesizers, digital pianos, drum kits, violins, harmoniums, tablas, amplifiers, and studio microphones.',
        subcategories: ['Acoustic & Electric Guitars', 'Keyboards, Synthesizers & Pianos', 'Drums & Percussion', 'Indian Classical (Tabla, Harmonium, Sitar)', 'Amplifiers & Studio Mixers'],
        relatedCategories: ['Electronics', 'Events & Entertainment', 'Books & Hobbies', 'Tutorial & Classes'],
    },
    {
        name: 'Art, Antiques & Collectibles',
        icon: '🎨',
        color: '#d97706',
        description: 'Paintings, rare coins, antiques & vintage items',
        seoTitle: 'Art, Paintings, Vintage Decor & Collectibles in India | NegoBid',
        seoDescription: 'Explore handmade canvas paintings, brass handicrafts, vintage clocks, philately stamps, numismatic coins, and traditional Indian art on NegoBid.',
        longDescription: 'Discover original paintings, traditional handicrafts, brass sculptures, vintage gramophones, commemorative coin collections, and rare stamps.',
        subcategories: ['Canvas Paintings & Wall Art', 'Brass & Traditional Handicrafts', 'Vintage Clocks & Decor', 'Coins & Stamp Collections'],
        relatedCategories: ['Furniture', 'Books & Hobbies', 'Fashion Accessories & Jewelry', 'Musical Instruments'],
    },
    {
        name: 'Industrial & Heavy Machinery',
        icon: '⚙️',
        color: '#475569',
        description: 'Manufacturing machines, lathe, CNC & factory gear',
        seoTitle: 'Industrial & Heavy Machinery for Sale in India – CNC, Lathe & Factory Gear | NegoBid',
        seoDescription: 'Buy and sell CNC machines, lathe machines, packaging units, air compressors, earthmovers, and manufacturing plant machinery on NegoBid.',
        longDescription: 'Source industrial fabrication tools, lathe and CNC machines, hydraulic presses, packaging machinery, air compressors, and construction earthmovers.',
        subcategories: ['Lathe, CNC & Workshop Machines', 'Packaging & Printing Machinery', 'Air Compressors & Pumps', 'Earthmoving & Crane Equipment'],
        relatedCategories: ['Commercial Equipment', 'Construction Materials & Tools', 'Solar & Energy Equipment', 'Business'],
    },
    {
        name: 'Food, Catering & Produce',
        icon: '🍏',
        color: '#65a30d',
        description: 'Catering services, bakery, sweets & farm produce',
        seoTitle: 'Catering Services, Tiffin Centers & Wholesale Food Produce | NegoBid',
        seoDescription: 'Find wedding and party caterers, home tiffin services, custom bakeries, wholesale spices, grains, and regional food suppliers on NegoBid.',
        longDescription: 'Connect with wedding and corporate caterers, daily home-cooked tiffin providers, custom cake bakers, and wholesale grocery or spice suppliers.',
        subcategories: ['Wedding & Party Catering', 'Daily Tiffin & Meal Services', 'Custom Bakery & Confectionery', 'Wholesale Grains, Spices & Produce'],
        relatedCategories: ['Event Planning & Venue Rental', 'Events & Entertainment', 'Agriculture & Farming', 'Commercial Equipment'],
    },
    {
        name: 'Solar & Energy Equipment',
        icon: '⚡',
        color: '#ca8a04',
        description: 'Solar panels, inverters, batteries & generators',
        seoTitle: 'Solar Panels, Inverters & Battery Backup Systems in India | NegoBid',
        seoDescription: 'Buy and sell rooftop solar panels, solar inverters, tubular batteries, lithium battery packs, and solar water heaters across India on NegoBid.',
        longDescription: 'Explore rooftop on-grid and off-grid solar systems, home inverters, tubular batteries, solar street lights, and power backup solutions.',
        subcategories: ['Rooftop Solar Panels & Kits', 'Home Inverters & UPS', 'Tubular & Lithium Batteries', 'Solar Water Heaters & Lights'],
        relatedCategories: ['Home Appliances', 'Commercial Equipment', 'Construction Materials & Tools', 'Agriculture & Farming'],
    },
    {
        name: 'Commercial & Office Furniture',
        icon: '🗄️',
        color: '#78350f',
        description: 'Office chairs, desks, cubicles & reception counters',
        seoTitle: 'Office Chairs, Workstations & Commercial Furniture in India | NegoBid',
        seoDescription: 'Buy and sell ergonomic office chairs, modular workstations, conference tables, steel almirahs, and reception desks at great prices on NegoBid.',
        longDescription: 'Set up or liquidate office furniture including ergonomic mesh chairs, boss chairs, modular workstations, conference tables, and filing cabinets.',
        subcategories: ['Ergonomic & Revolving Office Chairs', 'Modular Workstations & Desks', 'Conference & Reception Tables', 'Steel Almirahs & Filing Racks'],
        relatedCategories: ['Furniture', 'Business', 'Commercial Equipment', 'Electronics'],
    },
    {
        name: 'Medical & Healthcare Equipment',
        icon: '🏥',
        color: '#0891b2',
        description: 'Hospital beds, wheelchairs, monitors & medical tools',
        seoTitle: 'Medical & Home Healthcare Equipment in India – Wheelchairs & Beds | NegoBid',
        seoDescription: 'Find hospital beds, wheelchairs, oxygen concentrators, CPAP machines, patient monitors, and clinic furniture across India on NegoBid.',
        longDescription: 'Browse home-care and clinical medical devices including manual and electric wheelchairs, adjustable Fowler beds, oxygen concentrators, and diagnostic gear.',
        subcategories: ['Wheelchairs & Mobility Aids', 'Adjustable Hospital & Patient Beds', 'Oxygen Concentrators & CPAP', 'Clinic & Diagnostic Equipment'],
        relatedCategories: ['Health & Beauty', 'Services', 'Commercial Equipment', 'Home Appliances'],
    },
    {
        name: 'Construction Materials & Tools',
        icon: '🧱',
        color: '#b45309',
        description: 'Cement, steel, tiles, hardware & power tools',
        seoTitle: 'Construction Materials, Tiles, Steel & Power Tools in India | NegoBid',
        seoDescription: 'Source building materials, floor tiles, sanitaryware, scaffolding, plywood, electrical fittings, and power tools from suppliers on NegoBid.',
        longDescription: 'Connect with hardware dealers and contractors for vitrified tiles, marble, TMT bars, scaffolding, doors, sanitaryware, and heavy-duty power tools.',
        subcategories: ['Tiles, Marble & Flooring', 'Doors, Windows & Plywood', 'Sanitaryware & Plumbing Fittings', 'Scaffolding & Construction Tools'],
        relatedCategories: ['Real Estate', 'Industrial & Heavy Machinery', 'Commercial Equipment', 'Solar & Energy Equipment'],
    },
    {
        name: 'Automobile Spare Parts & Accessories',
        icon: '🛞',
        color: '#0284c7',
        description: 'Car & bike parts, tyres, alloys & lubricants',
        seoTitle: 'Car & Bike Spare Parts, Tyres & Auto Accessories in India | NegoBid',
        seoDescription: 'Buy and sell car alloy wheels, tyres, car stereo systems, seat covers, helmets, bike exhausts, and genuine automobile spare parts on NegoBid.',
        longDescription: 'Find car and motorcycle tyres, alloy wheels, Android car stereos, dashcams, riding helmets, batteries, and OEM replacement spare parts.',
        subcategories: ['Tyres & Alloy Wheels', 'Car Audio, Dashcams & GPS', 'Helmets & Riding Gear', 'Engine, Body & Replacement Parts'],
        relatedCategories: ['Vehicles', 'Bikes & Scooters', 'Electronics', 'Services'],
    },
    {
        name: 'IT Services & Web Development',
        icon: '🌐',
        color: '#2563eb',
        description: 'Web design, software development, SEO & app creation',
        seoTitle: 'IT Services, Website Design & App Development in India | NegoBid',
        seoDescription: 'Hire web developers, mobile app creators, SEO experts, graphic designers, and software agencies across India on NegoBid.',
        longDescription: 'Connect with Indian software developers and digital agencies for business websites, e-commerce stores, Android/iOS apps, CRM software, and SEO.',
        subcategories: ['Website Design & Development', 'Mobile App Development', 'E-Commerce & Shopify Setup', 'SEO & Digital Marketing', 'Custom ERP & Billing Software'],
        relatedCategories: ['Services', 'Jobs', 'Business', 'Electronics'],
    },
    {
        name: 'Event Planning & Venue Rental',
        icon: '🎪',
        color: '#c026d3',
        description: 'Marriage lawns, banquets, DJs & decorators',
        seoTitle: 'Wedding Planners, Banquet Halls & Event Decorators in India | NegoBid',
        seoDescription: 'Discover banquet halls, marriage lawns, floral decorators, tent houses, and full-service wedding planners in your city on NegoBid.',
        longDescription: 'Book banquet halls, marriage gardens, conference venues, stage and floral decorators, and event management teams for weddings and corporate functions.',
        subcategories: ['Banquet Halls & Marriage Lawns', 'Wedding & Stage Decorators', 'Tent House & Event Rentals', 'Corporate Event Planners'],
        relatedCategories: ['Events & Entertainment', 'Food, Catering & Produce', 'Matrimony', 'Services'],
    },
    {
        name: 'Security, Surveillance & CCTV',
        icon: '📹',
        color: '#52525b',
        description: 'CCTV cameras, biometric locks & security services',
        seoTitle: 'CCTV Cameras, Biometric Systems & Security Services in India | NegoBid',
        seoDescription: 'Buy and install HD CCTV camera kits, Wi-Fi IP cameras, video door phones, biometric attendance machines, and security guard services on NegoBid.',
        longDescription: 'Protect your home, shop, or office with HD CCTV surveillance systems, DVR/NVRs, smart digital door locks, fire alarms, and trained security personnel.',
        subcategories: ['CCTV Camera Kits & DVR/NVR', 'Wi-Fi IP & Smart Home Cameras', 'Biometric Attendance & Smart Locks', 'Security Guard & Agency Services'],
        relatedCategories: ['Electronics', 'Services', 'Real Estate', 'IT Services & Web Development'],
    },
    {
        name: 'PG, Hostels & Co-Living',
        icon: '🛏️',
        color: '#ea580c',
        description: 'Boys & girls PG, working hostels, room sharing & co-living',
        seoTitle: 'PG, Hostels & Co-Living Rooms in India – Boys & Girls Paying Guest | NegoBid',
        seoDescription: 'Find verified Boys PG, Girls PG, student hostels, single/twin sharing rooms, and furnished co-living spaces with food across Indian cities on NegoBid.',
        longDescription: 'Browse single, double, and triple-sharing Paying Guest accommodations, student hostels, and managed co-living rooms near IT parks, colleges, and metro hubs.',
        subcategories: [
            'Girls PG with Food',
            'Boys PG with Food',
            'Co-Living for Working Professionals',
            'Student Hostels & Mess',
            'Single Private Room PG',
            'Flatmate & Room Sharing (No Brokerage)',
            'Short-Stay Executive Guest Houses',
        ],
        relatedCategories: ['Real Estate', 'Furniture', 'Home Appliances', 'Food, Catering & Produce'],
    },
    {
        name: 'Computers, Laptops & Peripherals',
        icon: '🖥️',
        color: '#0284c7',
        description: 'Windows laptops, MacBooks, gaming PCs, monitors & printers',
        seoTitle: 'Buy & Sell Used Laptops, MacBooks, Gaming PCs & Monitors in India | NegoBid',
        seoDescription: 'Shop pre-owned and new Windows laptops, Apple MacBooks, custom gaming PCs, monitors, graphics cards, printers, and SSD peripherals on NegoBid.',
        longDescription: 'Compare verified local listings for laptops, Apple MacBooks, desktop workstations, gaming GPUs, IPS/4K monitors, laser printers, and networking equipment.',
        subcategories: [
            'Windows Laptops & Ultrabooks',
            'Apple MacBooks & iMacs',
            'Custom Gaming PCs & Workstations',
            'LED, IPS & Curved Monitors',
            'Laser & InkTank Printers / Scanners',
            'Graphics Cards (GPU), RAM & SSDs',
            'Mechanical Keyboards, Mice & Webcams',
            'Wi-Fi Mesh Routers & UPS Backup',
        ],
        relatedCategories: ['Electronics', 'Mobiles', 'IT Services & Web Development', 'Commercial & Office Furniture'],
    },
    {
        name: 'Commercial Vehicles, Autos & Tractors',
        icon: '🚚',
        color: '#2563eb',
        description: 'Pickup trucks, Tata Ace, autos, e-rickshaws, buses & tractors',
        seoTitle: 'Commercial Vehicles, Mini Trucks, Autos & Tractors for Sale in India | NegoBid',
        seoDescription: 'Buy and sell used commercial vehicles, Tata Ace mini trucks, Mahindra Bolero pickups, passenger autos, e-rickshaws, buses, and tractors on NegoBid.',
        longDescription: 'Connect directly with fleet owners, transport operators, and farmers buying or selling mini trucks, goods carriers, e-rickshaws, tourist buses, and earthmovers.',
        subcategories: [
            'Mini Trucks & Pickup Vans (Tata Ace, Bolero)',
            'Auto Rickshaws & Electric E-Rickshaws',
            'Heavy Trucks, Tippers & Lorries',
            'Tempo Travellers, School & Tourist Buses',
            'Tractors, Trolleys & Rotavators',
            'JCB, Backhoe Loaders & Cranes',
            'Delivery & Refrigerated Cargo Vans',
        ],
        relatedCategories: ['Vehicles', 'Agriculture & Farming', 'Industrial & Heavy Machinery', 'Automobile Spare Parts & Accessories'],
    },
    {
        name: 'Home Repair, Cleaning & Pest Control',
        icon: '🔧',
        color: '#0d9488',
        description: 'Electricians, plumbers, AC technicians, cleaning & painting',
        seoTitle: 'Home Repair, AC Servicing, Plumbers, Electricians & Cleaning in India | NegoBid',
        seoDescription: 'Book trusted local electricians, plumbers, AC repair mechanics, carpenters, deep home cleaners, waterproofing, and pest control services on NegoBid.',
        longDescription: 'Hire experienced doorstep technicians for split AC installation and gas refill, electrical wiring, bathroom plumbing, sofa cleaning, painting, and termite control.',
        subcategories: [
            'AC Servicing, Repair & Gas Refill',
            'Electrician, Inverter & Wiring Work',
            'Plumber, Water Tank & Bathroom Fitting',
            'Carpenter, Door Lock & Modular Repair',
            'Full Home, Sofa & Bathroom Deep Cleaning',
            'Pest, Termite & Mosquito Control',
            'House Painting, Putty & Waterproofing',
            'RO Purifier, Geyser & Washing Machine Repair',
        ],
        relatedCategories: ['Services', 'Home Appliances', 'Construction Materials & Tools', 'Real Estate'],
    },
    {
        name: 'Packers, Movers & Transport',
        icon: '🚚',
        color: '#d97706',
        description: 'House shifting, inter-city relocation, bike/car transport & tempo rent',
        seoTitle: 'Packers and Movers, House Shifting & Tempo Rental in India | NegoBid',
        seoDescription: 'Find reliable local and domestic packers and movers, household shifting teams, mini-truck tempo rentals, and car/bike transport across India on NegoBid.',
        longDescription: 'Compare verified local shifting teams and transport providers for within-city flat relocation, inter-state home shifting, office moves, and vehicle carriers.',
        subcategories: [
            'Local Within-City House Shifting',
            'Domestic Inter-City Packers & Movers',
            'Mini Truck / Tata Ace Tempo on Rent',
            'Bike & Car Carrier Transport',
            'Office, Shop & Godown Relocation',
            'Luggage, Box & Student Shifting',
            'Household Storage & Warehousing',
        ],
        relatedCategories: ['Services', 'Real Estate', 'Commercial Vehicles, Autos & Tractors', 'Furniture'],
    },
    {
        name: 'Freelance, Digital Marketing & Design',
        icon: '🎯',
        color: '#7c3aed',
        description: 'Graphic design, video editing, social media, GST/CA & business help',
        seoTitle: 'Freelancers, Graphic Designers, Digital Marketing & CA Services | NegoBid',
        seoDescription: 'Connect with Indian graphic designers, video editors, social media managers, GST/tax consultants, and freelance creators on NegoBid.',
        longDescription: 'Hire skilled freelancers and local agencies for logo and packaging design, Reels/YouTube video editing, social media management, and GST/accounting filings.',
        subcategories: [
            'Logo, Graphic & Packaging Design',
            'Video Editing, Reels & Motion Graphics',
            'Social Media & Local Business Promotion',
            'GST Registration, ITR & Accounting',
            'Company Registration, Trademark & Legal',
            'Product & Commercial Photography',
            'Content Writing, Resume & Translation',
        ],
        relatedCategories: ['IT Services & Web Development', 'Business', 'Jobs', 'Services'],
    },
    {
        name: 'Baby Care, Maternity & School Supplies',
        icon: '🍼',
        color: '#ec4899',
        description: 'Baby strollers, cribs, car seats, school bags & maternity items',
        seoTitle: 'Baby Strollers, Cribs, Car Seats & School Supplies in India | NegoBid',
        seoDescription: 'Buy and sell gently used or new baby prams, wooden cribs, infant car seats, walkers, high chairs, school bags, and maternity gear on NegoBid.',
        longDescription: 'Save on clean, gently used baby gear including foldable travel strollers, baby cots, car seats, high chairs, breast pumps, and school essentials.',
        subcategories: [
            'Baby Strollers, Prams & Pushchairs',
            'Wooden Baby Cribs, Cots & Cradles',
            'Infant Car Seats & Baby Carriers',
            'Feeding High Chairs, Walkers & Rockers',
            'School Bags, Cycles & Study Kits',
            'Maternity Wear & Nursing Accessories',
        ],
        relatedCategories: ['Kids & Toys', 'Fashion', 'Furniture', 'Books & Hobbies'],
    },
    {
        name: 'Machinery, B2B Wholesale & Raw Materials',
        icon: '🏭',
        color: '#475569',
        description: 'Wholesale stock, packaging supplies, small manufacturing & raw materials',
        seoTitle: 'B2B Wholesale Suppliers, Packaging & Small Manufacturing Machines | NegoBid',
        seoDescription: 'Source wholesale garments, FMCG stock, corrugated boxes, pouch packaging machines, flour mills, and B2B raw materials across India on NegoBid.',
        longDescription: 'Connect manufacturers, wholesalers, and shopkeepers for bulk retail inventory, packaging materials, small-scale Udyog machines, and industrial supplies.',
        subcategories: [
            'Small Business & Cottage Udyog Machines',
            'Packaging Boxes, Pouches & Bottles',
            'Wholesale Garments, Sarees & Textiles',
            'FMCG, Kirana & General Wholesale',
            'Food Processing, Pulverizer & Oil Mills',
            'Printing, Lamination & Signage Machines',
        ],
        relatedCategories: ['Industrial & Heavy Machinery', 'Business', 'Commercial Equipment', 'Construction Materials & Tools'],
    },
    {
        name: 'Other',
        icon: '📦',
        color: '#64748b',
        description: 'Miscellaneous items, unique products & general ads',
        seoTitle: 'General Classifieds & Miscellaneous Items in India | NegoBid',
        seoDescription: 'Browse unique products, surplus inventory, packaging supplies, and general classified ads across India on NegoBid.',
        longDescription: 'Explore miscellaneous local classified listings, unique items, surplus stock, and community announcements that span multiple categories.',
        subcategories: ['General Household Items', 'Surplus & Clearance Stock', 'Packaging & Storage Supplies', 'Community & Miscellaneous'],
        relatedCategories: ['Furniture', 'Electronics', 'Books & Hobbies', 'Business'],
    },
]

export const CATEGORIES: string[] = CATEGORIES_DATA.map(c => c.name)

export function getCategoryMeta(name: string): CategoryMeta {
    const found = CATEGORIES_DATA.find(c => c.name.toLowerCase() === name.toLowerCase())
    if (found) return found
    return {
        name,
        icon: '📦',
        color: '#64748b',
        description: 'Classified ad listings across India',
        seoTitle: `${name} Classifieds in India – Buy & Sell Near You | NegoBid`,
        seoDescription: `Browse and post free ${name} classified ads across India on NegoBid. Connect directly with local buyers and sellers.`,
        longDescription: `Explore verified ${name} advertisements across Indian cities. Compare listings and connect directly with sellers on NegoBid.`,
        subcategories: [],
        relatedCategories: ['Real Estate', 'Vehicles', 'Mobiles', 'Electronics', 'Jobs', 'Services'],
    }
}

/**
 * Minimum active ads threshold before displaying exact listing counts publicly
 * on the Home page, Category Grid, Location Hubs, or Left Sidebars.
 * Internal sorting still uses real counts even while public numbers are hidden.
 */
export const PUBLIC_AD_COUNT_THRESHOLD = 5000

export interface CuratedSeoTopic {
    slug: string
    label: string
    shortLabel: string
    icon: string
    category: string
    searchTerms: string[]
    seoTitle: string
    seoDescription: string
    h1Title: string
    isTop?: boolean
}

export const CURATED_SEO_TOPICS: CuratedSeoTopic[] = [
    {
        slug: 'house-rent',
        label: 'House Rent',
        shortLabel: 'House Rent',
        icon: '🏠',
        category: 'Real Estate',
        searchTerms: ['house rent', 'house for rent', 'independent house', 'rental house', 'room rent', 'bhk rent'],
        seoTitle: 'Free Ads for House Rent in India – Direct Owner Houses & Rooms for Rent | NegoBid',
        seoDescription: 'Browse & post free ads for house rent across India on NegoBid. Find independent houses, flats, portions, and family homes for rent directly from owners (0% brokerage).',
        h1Title: 'Free Ads for House Rent & Owner Rentals',
        isTop: true,
    },
    {
        slug: 'flats-apartments',
        label: 'Flats & Apartments',
        shortLabel: 'Flats & Apartments',
        icon: '🏢',
        category: 'Real Estate',
        searchTerms: ['flat', 'apartment', '1bhk', '2bhk', '3bhk', '1 bhk', '2 bhk', '3 bhk'],
        seoTitle: 'Flats & Apartments for Sale & Rent in India – 1BHK, 2BHK, 3BHK | NegoBid',
        seoDescription: 'Browse verified 1BHK, 2BHK, and 3BHK flats and apartments for rent or sale across Indian cities on NegoBid. Contact owners and builders directly.',
        h1Title: 'Flats & Apartments for Rent & Sale',
        isTop: true,
    },
    {
        slug: 'used-cars',
        label: 'Cars & SUVs',
        shortLabel: 'Cars & SUVs',
        icon: '🚗',
        category: 'Vehicles',
        searchTerms: ['car', 'sedan', 'suv', 'hatchback', 'maruti', 'hyundai', 'tata', 'mahindra', 'honda', 'toyota'],
        seoTitle: 'Used Cars & SUVs for Sale in India – Direct Owner Pre-Owned Cars | NegoBid',
        seoDescription: 'Buy and sell second-hand cars, hatchbacks, sedans, and SUVs across India on NegoBid. Compare prices, inspect locally, and deal directly with car owners.',
        h1Title: 'Used Cars & SUVs for Sale',
        isTop: true,
    },
    {
        slug: 'plots-land',
        label: 'Plots & Lands',
        shortLabel: 'Plots & Lands',
        icon: '📐',
        category: 'Real Estate',
        searchTerms: ['plot', 'land', 'acre', 'sqft', 'guntha', 'bigha', 'residential plot', 'agricultural land'],
        seoTitle: 'Plots & Land for Sale in India – Residential, Commercial & Farm Land | NegoBid',
        seoDescription: 'Explore residential plots, NA plots, commercial land, and agricultural land for sale across India on NegoBid. Connect directly with genuine landowners.',
        h1Title: 'Plots & Land for Sale',
        isTop: true,
    },
    {
        slug: 'office-rent-buy',
        label: 'Office Rent / Buy',
        shortLabel: 'Office Rent / Buy',
        icon: '🏛️',
        category: 'Real Estate',
        searchTerms: ['office', 'coworking', 'commercial space', 'workstation', 'it space', 'corporate'],
        seoTitle: 'Office Space for Rent & Sale in India – Furnished & Commercial Offices | NegoBid',
        seoDescription: 'Find furnished and bare-shell office spaces, co-working seats, and commercial properties for rent or sale across major Indian business hubs on NegoBid.',
        h1Title: 'Office Space for Rent & Buy',
    },
    {
        slug: 'shops-commercial',
        label: 'Shops & Showrooms',
        shortLabel: 'Shops & Showrooms',
        icon: '🏪',
        category: 'Real Estate',
        searchTerms: ['shop', 'showroom', 'retail', 'godown', 'warehouse', 'shutter', 'commercial'],
        seoTitle: 'Commercial Shops, Showrooms & Godowns for Rent & Sale in India | NegoBid',
        seoDescription: 'Browse retail shops, main-road showrooms, warehouses, and commercial spaces for rent or sale across India on NegoBid.',
        h1Title: 'Commercial Shops & Showrooms',
    },
    {
        slug: 'restaurants-cafes',
        label: 'Restaurants & Cafes',
        shortLabel: 'Restaurants & Cafes',
        icon: '🍽️',
        category: 'Business',
        searchTerms: ['restaurant', 'cafe', 'cloud kitchen', 'hotel', 'bakery', 'food court', 'dhaba', 'catering'],
        seoTitle: 'Restaurants, Cafes & Cloud Kitchens for Rent & Sale in India | NegoBid',
        seoDescription: 'Discover running restaurants, cafes, cloud kitchens, food setups, and hospitality spaces for rent, lease, or takeover across India on NegoBid.',
        h1Title: 'Restaurants, Cafes & Food Businesses',
    },
    {
        slug: 'property-for-rent',
        label: 'All Rent Listings',
        shortLabel: 'All Rent Listings',
        icon: '🔑',
        category: 'Real Estate',
        searchTerms: ['rent', 'lease', 'pg', 'hostel', 'tenant', 'to-let', 'to let'],
        seoTitle: 'Property for Rent in India – Houses, Flats, PG, Shops & Offices | NegoBid',
        seoDescription: 'Explore all rental properties across India on NegoBid — houses, flats, PG rooms, shops, and offices listed directly by owners.',
        h1Title: 'Properties for Rent',
    },
]

export function getCuratedTopicBySlug(topicSlug?: string | null): CuratedSeoTopic | undefined {
    if (!topicSlug) return undefined
    const clean = topicSlug.trim().toLowerCase()
    return CURATED_SEO_TOPICS.find(t => t.slug === clean)
}

export interface HotBrowseTopic {
    id: string
    topicSlug?: string
    label: string
    icon: string
    href: string
    category?: string
    isTop?: boolean
}

/**
 * High-intent everyday Indian search topics highlighted in the Left Category Sidebar
 * using clean, 100% search-engine-indexable canonical paths (never `noindex` query strings!).
 */
export const HOT_BROWSE_TOPICS: HotBrowseTopic[] = [
    {
        id: 'live-rfqs',
        label: 'Live Buyer RFQs',
        icon: '🎯',
        href: '/requirements',
        isTop: true,
    },
    {
        id: 'verified-sellers',
        label: 'Sellers & Products',
        icon: '🏢',
        href: '/businesses',
        isTop: true,
    },
    {
        id: 'packaging',
        label: 'Packaging & Boxes',
        icon: '📦',
        href: '/ads/category/packaging-printing-branding',
        category: 'Packaging, Printing & Branding',
        isTop: true,
    },
    {
        id: 'industrial',
        label: 'Machinery & Raw Material',
        icon: '🏭',
        href: '/ads/category/industrial-machinery-raw-materials',
        category: 'Industrial, Machinery & Raw Materials',
        isTop: true,
    },
    {
        id: 'wholesale',
        label: 'Wholesale & Apparel',
        icon: '🧥',
        href: '/ads/category/wholesale-apparel-fmcg',
        category: 'Wholesale, Apparel & FMCG',
        isTop: true,
    },
    {
        id: 'b2b-it',
        label: 'IT & B2B Agencies',
        icon: '💻',
        href: '/ads/category/b2b-services-it-agencies',
        category: 'B2B Services, IT & Agencies',
        isTop: true,
    },
    {
        id: 'commercial-eq',
        label: 'Commercial Equipment',
        icon: '⚙️',
        href: '/ads/category/commercial-equipment',
        category: 'Commercial Equipment',
    },
    {
        id: 'construction',
        label: 'Construction & Tools',
        icon: '🧱',
        href: '/ads/category/construction-materials-and-tools',
        category: 'Construction Materials & Tools',
    },
    {
        id: 'solar',
        label: 'Solar & Energy Gear',
        icon: '☀️',
        href: '/ads/category/solar-and-energy-equipment',
        category: 'Solar & Energy Equipment',
    },
    {
        id: 'agro',
        label: 'Agro & Food Bulk',
        icon: '🌾',
        href: '/ads/category/agriculture-and-farming',
        category: 'Agriculture & Farming',
    },
]

export const SIDEBAR_CATEGORY_LABELS: Record<string, string> = {
    'Packaging, Printing & Branding': 'Packaging & Printing',
    'Industrial, Machinery & Raw Materials': 'Industrial & Raw Materials',
    'Wholesale, Apparel & FMCG': 'Wholesale, Apparel & FMCG',
    'B2B Services, IT & Agencies': 'IT, Software & B2B Agencies',
    'Construction Materials & Tools': 'Construction & Steel',
    'Solar & Energy Equipment': 'Solar & Clean Energy',
    'Commercial Equipment': 'Commercial & Hotel Gear',
    'Industrial & Heavy Machinery': 'Heavy Machinery & CNC',
    'Medical & Healthcare Equipment': 'Medical & Lab Supplies',
    'Agriculture & Farming': 'Agro & Food Processing',
    'Commercial & Office Furniture': 'Office & Commercial Setup',
    'Computers, Laptops & Peripherals': 'Enterprise IT & Hardware',
    'Security, Surveillance & CCTV': 'Security & Access Control',
    'Packers, Movers & Transport': 'Freight, Cargo & Logistics',
    Business: 'Distributorship & Franchises',
}

/**
 * Curated B2B & Commercial Sourcing categories shown in NegoBid's primary
 * Industry Grid, Left Sourcing Sidebar, and Search Category Picker.
 * Excludes consumer classified categories (Matrimony, Pets, Kids, Bikes, etc.).
 */
export const B2B_PRIORITY_CATEGORIES: string[] = [
    'Packaging, Printing & Branding',
    'Industrial, Machinery & Raw Materials',
    'Wholesale, Apparel & FMCG',
    'B2B Services, IT & Agencies',
    'Construction Materials & Tools',
    'Solar & Energy Equipment',
    'Commercial Equipment',
    'Industrial & Heavy Machinery',
    'Agriculture & Farming',
    'Food, Catering & Produce',
    'Medical & Healthcare Equipment',
    'Commercial & Office Furniture',
    'Computers, Laptops & Peripherals',
    'Security, Surveillance & CCTV',
    'Automobile Spare Parts & Accessories',
    'Commercial Vehicles, Autos & Tractors',
    'Packers, Movers & Transport',
    'Electronics',
    'Business',
    'Services',
]

export const B2B_PRIORITY_SET = new Set(
    B2B_PRIORITY_CATEGORIES.map(n => n.toLowerCase())
)

export const PINNED_HOT_CATEGORIES = new Set([
    'packaging, printing & branding',
    'industrial, machinery & raw materials',
    'wholesale, apparel & fmcg',
    'b2b services, it & agencies',
    'construction materials & tools',
    'solar & energy equipment',
])

export interface RankedSidebarCategory {
    name: string
    displayLabel: string
    icon: string
    color: string
    count: number
    isHot: boolean
}

/**
 * Orders categories dynamically so:
 * 1. Categories containing active ads appear at the top (sorted by ad count desc, with Real Estate, Cars/Vehicles & Jobs winning ties),
 * 2. Core flagship categories (Real Estate, Vehicles, Jobs) always stay in the top visible list even on cold start,
 * 3. Remaining categories follow curated Indian demand priority rather than arbitrary alphabetical order.
 */
export function rankCategoriesByAdsAndDemand(
    categoryNames: string[],
    countByLowerName: Map<string, number>
): RankedSidebarCategory[] {
    const demandPriority = new Map<string, number>()
    B2B_PRIORITY_CATEGORIES.forEach((name, idx) => {
        demandPriority.set(name.trim().toLowerCase(), idx)
    })
    CATEGORIES_DATA.forEach((c, idx) => {
        const key = c.name.trim().toLowerCase()
        if (!demandPriority.has(key)) {
            demandPriority.set(key, 100 + idx)
        }
    })

    const uniqueNames = Array.from(
        new Set([
            ...CATEGORIES_DATA.map(c => c.name),
            ...categoryNames.filter(Boolean),
        ])
    )

    const enriched = uniqueNames.map(name => {
        const lower = name.trim().toLowerCase()
        const meta = getCategoryMeta(name)
        const count = countByLowerName.get(lower) || 0
        const isCoreTop3 = PINNED_HOT_CATEGORIES.has(lower)
        const priority =
            lower === 'other'
                ? 9999
                : demandPriority.has(lower)
                ? demandPriority.get(lower)!
                : 500

        return {
            name,
            displayLabel: SIDEBAR_CATEGORY_LABELS[name] || name,
            icon: meta.icon,
            color: meta.color,
            count,
            isHot: PINNED_HOT_CATEGORIES.has(lower) || count >= 3,
            _isCoreTop3: isCoreTop3,
            _priority: priority,
        }
    })

    enriched.sort((a, b) => {
        if (a.name.toLowerCase() === 'other') return 1
        if (b.name.toLowerCase() === 'other') return -1

        const aHasAds = a.count > 0
        const bHasAds = b.count > 0

        // Categories with real active ads lead first, ordered by ad volume + flagship demand tie-breaker
        if (aHasAds && bHasAds) {
            // Keep Real Estate & Cars/Vehicles at the very top when they have active listings
            if (a._isCoreTop3 !== b._isCoreTop3 && Math.abs(a.count - b.count) <= 2) {
                return a._isCoreTop3 ? -1 : 1
            }
            if (b.count !== a.count) return b.count - a.count
            return a._priority - b._priority
        }
        if (aHasAds !== bHasAds) {
            return aHasAds ? -1 : 1
        }

        // Among 0-count categories, ensure Real Estate, Vehicles, and Jobs lead immediately
        if (a._isCoreTop3 !== b._isCoreTop3) {
            return a._isCoreTop3 ? -1 : 1
        }
        return a._priority - b._priority
    })

    // Guarantee NegoBid's core B2B verticals stay within the top visible slots
    const topPinnedNames = [
        'packaging, printing & branding',
        'industrial, machinery & raw materials',
        'wholesale, apparel & fmcg',
        'b2b services, it & agencies',
    ]
    const result = [...enriched]
    let insertPos = Math.min(
        result.filter(r => r.count > 0).length,
        4
    )
    for (const key of topPinnedNames) {
        const idx = result.findIndex(r => r.name.toLowerCase() === key)
        if (idx > 5) {
            const [item] = result.splice(idx, 1)
            result.splice(insertPos, 0, item)
            insertPos++
        }
    }

    return result.map(({ _isCoreTop3, _priority, ...clean }) => clean)
}

export interface CategorySuggestionMatch {
    category: string
    icon: string
    matchedSubcategory?: string
    reason: string
}

const SMART_CATEGORY_KEYWORD_RULES: Array<{
    keywords: string[]
    category: string
    subcategory?: string
}> = [
    { keywords: ['box', 'corrugated', 'carton', 'pouch', 'stand-up pouch', 'label', 'sticker', 'barcode', 'packaging', 'printing', 'mailer'], category: 'Packaging, Printing & Branding', subcategory: 'Corrugated Boxes & Cartons' },
    { keywords: ['machinery', 'cnc', 'lathe', 'steel', 'pipe', 'polymer', 'plastic granule', 'chemical', 'fabrication', 'raw material', 'manufacturing'], category: 'Industrial, Machinery & Raw Materials', subcategory: 'Industrial Machinery & Spare Parts' },
    { keywords: ['t-shirt', 'tshirt', 'uniform', 'garment', 'fabric', 'yarn', 'textile', 'corporate gift', 'fmcg', 'spice', 'wholesale', 'bulk apparel'], category: 'Wholesale, Apparel & FMCG', subcategory: 'Bulk T-Shirts, Uniforms & Garments' },
    { keywords: ['website', 'mobile app', 'software', 'erp', 'crm', 'seo', 'digital marketing', 'gst', 'trademark', 'cargo', 'freight', 'warehousing', 'agency'], category: 'B2B Services, IT & Agencies', subcategory: 'Web, Ecommerce & Mobile App Development' },
    { keywords: ['pg', 'paying guest', 'boys pg', 'girls pg', 'hostel', 'flatmate', 'roommate', 'co-living', 'coliving'], category: 'PG, Hostels & Co-Living', subcategory: 'Single Private Room PG' },
    { keywords: ['1bhk', '2bhk', '3bhk', '4bhk', '1 bhk', '2 bhk', '3 bhk', 'flat for rent', 'house for rent', 'to let', 'to-let', 'rental flat', 'tenant'], category: 'Real Estate', subcategory: 'Flats & Apartments for Rent' },
    { keywords: ['flat for sale', 'villa', 'duplex', 'independent house', 'penthouse', 'builder floor'], category: 'Real Estate', subcategory: 'Flats & Apartments for Sale' },
    { keywords: ['plot', 'na plot', 'land for sale', 'sqft plot', 'guntha', 'bigha', 'acre'], category: 'Real Estate', subcategory: 'Plots, NA Land & Agricultural Land' },
    { keywords: ['shop for rent', 'showroom', 'godown', 'warehouse', 'office space', 'commercial space'], category: 'Real Estate', subcategory: 'Shops, Showrooms & Godowns' },
    { keywords: ['maruti', 'swift', 'baleno', 'dzire', 'hyundai', 'creta', 'i20', 'venue', 'tata nexon', 'punch', 'harrier', 'mahindra', 'thar', 'scorpio', 'xuv', 'honda city', 'amaze', 'innova', 'fortuner', 'kia seltos', 'sonet', 'used car', 'sedan', 'hatchback'], category: 'Vehicles', subcategory: 'Used Hatchbacks & City Cars' },
    { keywords: ['tata ace', 'chota hathi', 'bolero pickup', 'ashok leyland', 'eicher', 'auto rickshaw', 'e-rickshaw', 'erickshaw', 'lorry', 'tipper', 'tempo traveller', 'jcb'], category: 'Commercial Vehicles, Autos & Tractors', subcategory: 'Mini Trucks & Pickup Vans (Tata Ace, Bolero)' },
    { keywords: ['activa', 'jupiter', 'access 125', 'ntorq', 'scooty', 'ola s1', 'ather', 'iqube', 'chetak'], category: 'Bikes & Scooters', subcategory: 'Petrol Scooters & Scooty (Activa, Jupiter)' },
    { keywords: ['royal enfield', 'bullet', 'classic 350', 'pulsar', 'splendor', 'apache', 'ktm', 'yamaha r15', 'mt15', 'shine', 'motorcycle', 'sports bike', 'bicycle', 'mtb cycle'], category: 'Bikes & Scooters', subcategory: 'Commuter Motorcycles (100cc–150cc)' },
    { keywords: ['iphone', 'samsung galaxy', 'oneplus', 'redmi', 'xiaomi', 'vivo', 'oppo', 'realme', 'pixel', 'iqoo', 'nothing phone', '5g phone', 'smartphone', 'ipad', 'airpods', 'smartwatch'], category: 'Mobiles', subcategory: '5G Android Smartphones' },
    { keywords: ['macbook', 'laptop', 'thinkpad', 'inspiron', 'pavilion', 'victus', 'tuf gaming', 'rog', 'gaming pc', 'monitor', 'graphics card', 'rtx', 'printer', 'laserjet', 'ssd'], category: 'Computers, Laptops & Peripherals', subcategory: 'Windows Laptops & Ultrabooks' },
    { keywords: ['dslr', 'mirrorless', 'canon eos', 'nikon', 'sony alpha', 'ps5', 'playstation', 'xbox', 'soundbar', 'home theatre', 'gimbal', 'drone'], category: 'Electronics', subcategory: 'DSLR, Mirrorless Cameras & Lenses' },
    { keywords: ['split ac', 'window ac', 'air conditioner', 'refrigerator', 'fridge', 'washing machine', 'smart tv', 'led tv', 'microwave', 'ro purifier', 'aquaguard', 'kent ro', 'geyser', 'cooler'], category: 'Home Appliances', subcategory: 'Split & Window Air Conditioners (AC)' },
    { keywords: ['sofa', 'recliner', 'double bed', 'king size bed', 'mattress', 'dining table', 'wardrobe', 'almirah', 'study table', 'dressing table', 'tv unit', 'shoe rack'], category: 'Furniture', subcategory: 'Sofa Sets, Recliners & Diwans' },
    { keywords: ['office chair', 'revolving chair', 'workstation', 'conference table', 'reception counter'], category: 'Commercial & Office Furniture', subcategory: 'Ergonomic & Revolving Office Chairs' },
    { keywords: ['hiring', 'vacancy', 'job opening', 'telecaller', 'accountant', 'sales executive', 'delivery boy', 'driver needed', 'receptionist', 'back office', 'fresher job'], category: 'Jobs', subcategory: 'Full-Time Office & Admin Jobs' },
    { keywords: ['ac repair', 'ac service', 'electrician', 'plumber', 'carpenter', 'pest control', 'deep cleaning', 'waterproofing', 'painter'], category: 'Home Repair, Cleaning & Pest Control', subcategory: 'AC Servicing, Repair & Gas Refill' },
    { keywords: ['packers', 'movers', 'house shifting', 'relocation', 'tempo for shifting'], category: 'Packers, Movers & Transport', subcategory: 'Local Within-City House Shifting' },
    { keywords: ['home tutor', 'tuition', 'maths tutor', 'physics tutor', 'cbse coaching', 'jee', 'neet', 'spoken english'], category: 'Tutorial & Classes', subcategory: 'Home Tutors (1-on-1)' },
    { keywords: ['cctv', 'hikvision', 'cp plus', 'biometric', 'smart lock'], category: 'Security, Surveillance & CCTV', subcategory: 'CCTV Camera Kits & DVR/NVR' },
    { keywords: ['stroller', 'pram', 'baby crib', 'baby cot', 'baby walker'], category: 'Baby Care, Maternity & School Supplies', subcategory: 'Baby Strollers, Prams & Pushchairs' },
    { keywords: ['puppy', 'labrador', 'german shepherd', 'golden retriever', 'persian cat', 'kitten', 'aquarium'], category: 'Pets', subcategory: 'Dogs & Puppies' },
    { keywords: ['tractor', 'sonalika', 'mahindra tractor', 'swaraj', 'power tiller', 'rotavator'], category: 'Agriculture & Farming', subcategory: 'Tractors & Power Tillers' },
    { keywords: ['treadmill', 'dumbbell', 'home gym', 'cricket bat', 'badminton'], category: 'Sports & Fitness', subcategory: 'Treadmills & Cardio Machines' },
    { keywords: ['guitar', 'yamaha keyboard', 'casio', 'drum kit', 'harmonium', 'tabla'], category: 'Musical Instruments', subcategory: 'Acoustic & Electric Guitars' },
]

/**
 * Recommends up to 3 best-fit Categories & Subcategories based on what the user types
 * in their Ad Title or Category Finder search input.
 */
export function suggestCategoriesFromText(rawText: string): CategorySuggestionMatch[] {
    const text = (rawText || '').trim().toLowerCase()
    if (text.length < 2) return []

    const results: CategorySuggestionMatch[] = []
    const seen = new Set<string>()

    // 1. High-precision keyword rule matching
    for (const rule of SMART_CATEGORY_KEYWORD_RULES) {
        const hit = rule.keywords.find(kw => text.includes(kw))
        if (hit && !seen.has(rule.category)) {
            const meta = getCategoryMeta(rule.category)
            seen.add(rule.category)
            results.push({
                category: meta.name,
                icon: meta.icon,
                matchedSubcategory: rule.subcategory,
                reason: `Matches "${hit}"`,
            })
            if (results.length >= 3) return results
        }
    }

    // 2. Direct match against Category names and Subcategory names
    for (const cat of CATEGORIES_DATA) {
        if (cat.name === 'Other' || seen.has(cat.name)) continue
        const matchedSub = cat.subcategories.find(sub => sub.toLowerCase().includes(text) || text.includes(sub.toLowerCase().split(' ')[0]))
        if (
            cat.name.toLowerCase().includes(text) ||
            cat.description.toLowerCase().includes(text) ||
            matchedSub
        ) {
            seen.add(cat.name)
            results.push({
                category: cat.name,
                icon: cat.icon,
                matchedSubcategory: matchedSub,
                reason: matchedSub ? `Subcategory: ${matchedSub}` : cat.description,
            })
            if (results.length >= 3) break
        }
    }

    return results
}

/**
 * Category-specific writing points shown right above the Description field so sellers
 * know exactly which details to include for fast approval and maximum buyer trust.
 */
export function getCategorySuggestedPoints(categoryName?: string | null): string[] {
    const cat = (categoryName || '').trim().toLowerCase()

    if (cat.includes('packaging') || cat.includes('industrial') || cat.includes('wholesale')) {
        return [
            'Exact product material, dimensions, GSM / grade, and customization options',
            'Minimum Order Quantity (MOQ), unit pricing slabs, and monthly supply capacity',
            'Dispatch lead time, GST % applicable, and whether trial samples are available',
        ]
    }
    if (cat.includes('b2b services') || cat.includes('agency')) {
        return [
            'Scope of deliverables, tech stack / specialization, and past B2B portfolio highlights',
            'Indicative project rate or retainer slab, turnaround timeline, and GST invoicing support',
            'Milestone payment schedule and post-delivery support terms',
        ]
    }
    if (cat.includes('real estate') || cat.includes('pg')) {
        return [
            'Exact configuration (1BHK / 2BHK / Single Room), carpet sq.ft & floor number',
            'Furnishing status (Furnished / Semi-Furnished), lift, car/bike parking & water supply',
            'Monthly maintenance, refundable security deposit & preferred tenant/buyer profile',
            'Nearby landmarks (metro station, school, IT park, main road distance)',
        ]
    }
    if (cat.includes('vehicle') || cat.includes('bike') || cat.includes('tractor')) {
        return [
            'Manufacturing year, exact variant/fuel type (Petrol / Diesel / CNG / EV) & KM driven',
            'Owner serial count (1st Owner / 2nd Owner), RTO registration code & RC status',
            'Insurance validity, tyre/battery condition & authorized service history',
            'Genuine reason for selling and preferred daytime inspection timing',
        ]
    }
    if (cat.includes('mobile') || cat.includes('computer') || cat.includes('laptop') || cat.includes('electronic')) {
        return [
            'Exact brand, model, RAM / storage capacity & purchase age',
            'Physical screen/body condition, battery health % & 100% working ports/cameras',
            'Whether original GST bill, retail box, original charger & brand warranty are included',
            'Local face-to-face testing availability before payment',
        ]
    }
    if (cat.includes('job')) {
        return [
            'Exact job role, daily responsibilities & work mode (On-site / Field / Hybrid)',
            'Monthly in-hand salary range, incentives, PF/ESI & working shift timings',
            'Minimum qualification, experience required & office interview location',
            'Confirm zero registration or joining fee is charged from candidates',
        ]
    }
    if (cat.includes('appliance') || cat.includes('furniture')) {
        return [
            'Brand, size/capacity (e.g. 1.5 Ton 5-Star, 300L, King Size 6x6 ft) & purchase year',
            'Current working/structural condition and any minor wear to note honestly',
            'Original invoice/compressor warranty status & floor/lift availability for pickup',
        ]
    }
    if (cat.includes('service') || cat.includes('repair') || cat.includes('packer') || cat.includes('freelance') || cat.includes('it service')) {
        return [
            'Exact services included, years of practical experience & areas/localities covered',
            'Transparent starting visit/project charges and turnaround time',
            'Tools, genuine spare parts, or post-service warranty provided to customers',
        ]
    }
    return [
        'Exact product or requirement specifications, dimensions/grade, and target quantity / MOQ',
        'Dispatch lead time, GST invoicing details, and sample or customization availability',
        'Delivery coverage (Local, State, Pan-India, or Export) and preferred payment terms',
    ]
}
