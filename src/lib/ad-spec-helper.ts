export interface SpecField {
    key: string
    label: string
    type: 'select' | 'text' | 'number'
    options?: string[]
    placeholder?: string
}

export const CATEGORY_SPEC_CONFIG: Record<string, SpecField[]> = {
    'Jobs': [
        { key: 'role', label: 'Designation / Job Role', type: 'text', placeholder: 'e.g. Sales Executive, Java Developer, Delivery Partner, Accountant, Nurse' },
        { key: 'companyName', label: 'Company / Employer Name', type: 'text', placeholder: 'e.g. TechCorp India, Tata Motors, Local Retailer, Private Clinic' },
        { key: 'salaryRange', label: 'Salary Range (Min - Max)', type: 'text', placeholder: 'e.g. ₹18,000 - ₹30,000 / Month or ₹4.5 - ₹8 LPA' },
        { key: 'payPeriod', label: 'Compensation / CTC Model', type: 'select', options: ['Monthly Salary', 'Annual CTC (LPA)', 'Weekly Wage', 'Daily Wage / Per Day', 'Hourly Rate', 'Fixed Salary + Incentives / Bonus', 'Commission / Performance Only', 'Stipend (for Interns)'] },
        { key: 'jobType', label: 'Employment Type & Shift', type: 'select', options: ['Full-Time (Day Shift)', 'Full-Time (Night Shift)', 'Part-Time', 'Work from Home (100% Remote)', 'Hybrid (Office + Remote)', 'Internship', 'Contract / Freelance', 'Rotational Shift'] },
        { key: 'qualification', label: 'Minimum Qualification', type: 'select', options: ['10th Pass / Matriculation', '12th Pass / Higher Secondary', 'ITI / Vocational Diploma', 'Polytechnic Diploma', 'Graduate / Bachelor Degree (BA/B.Sc/B.Com)', 'B.Tech / BE / BCA / MCA', 'Post Graduate / Master Degree', 'MBA / PGDM', 'Medical / Nursing / Pharmacy', 'Any Qualification / No Bar'] },
        { key: 'experience', label: 'Experience Required', type: 'select', options: ['Fresher / Entry Level (0 Years)', '0 - 1 Year Experience', '1 - 3 Years Experience', '3 - 5 Years Experience', '5 - 10 Years Experience', '10+ Years (Senior / Lead)'] },
        { key: 'openings', label: 'Total Number of Vacancies', type: 'number', placeholder: 'e.g. 5' },
        { key: 'skills', label: 'Key Skills Required', type: 'text', placeholder: 'e.g. MS Excel, English Communication, Python, React, Tally, Driving' },
        { key: 'perks', label: 'Benefits & Perks', type: 'text', placeholder: 'e.g. PF + ESIC Health Insurance, Free Food, Accommodation, Travel Allowance (TA/DA), Performance Bonus' },
        { key: 'hiringProcess', label: 'Hiring / Application Mode', type: 'select', options: ['Direct Call / WhatsApp HR', 'Direct Walk-in Interview', 'Email Resume / CV', 'Online Test / Telephonic Round'] }
    ],
    'Services': [
        { key: 'serviceCategory', label: 'Service Category / Specialization', type: 'select', options: [
            'Home Repair & Maintenance (Plumber / Electrician)',
            'AC, Refrigerator & Appliance Repair',
            'House Cleaning, Deep Cleaning & Sanitization',
            'Packers & Movers / House Shifting',
            'Pest Control & Disinfection',
            'Carpentry & Custom Furniture Work',
            'Wall Painting & Waterproofing',
            'Legal, GST & Chartered Accountant Services',
            'Event, Wedding & Catering Services',
            'Driver, Cab & Transport Services',
            'Beauty, Salon & Spa at Home',
            'Security Guards, Bouncers & CCTV Installation',
            'Tailoring, Boutique & Alterations',
            'Photography & Videography',
            'Other Professional & Home Services'
        ] },
        { key: 'servicePricing', label: 'Pricing / Rate Model', type: 'select', options: [
            'Starting from Base Price (₹)',
            'Fixed Rate per Service',
            'Per Hour Rate',
            'Per Day / Daily Wage',
            'Per Sq.Ft / Measured Area Rate',
            'Free Inspection & Quote on Call',
            'Custom Package / Negotiable'
        ] },
        { key: 'salaryRange', label: 'Estimated Rate / Price Range', type: 'text', placeholder: 'e.g. ₹299 - ₹799 / Visiting Charge ₹150 / ₹45 per sq.ft' },
        { key: 'serviceLocation', label: 'Service Delivery Location', type: 'select', options: ['Doorstep Service (At Customer Home/Office)', 'At Provider Workshop / Service Center', 'Remote / Online Consultation', 'Pan-City & District Coverage'] },
        { key: 'availability', label: 'Operating Hours & Availability', type: 'select', options: ['24x7 Emergency Service', 'All 7 Days (8 AM - 9 PM)', 'Monday to Saturday', 'Same Day Service (Within 2 Hours)', 'By Prior Appointment'] },
        { key: 'experience', label: 'Provider Experience', type: 'select', options: ['1 - 2 Years Experience', '3 - 5 Years Experience', '5 - 10 Years Experience', '10+ Years Master / Certified'] },
        { key: 'warranty', label: 'Service Guarantee & Warranty', type: 'select', options: ['30-Day Service Guarantee', '60-Day Repair Warranty', '100% Satisfaction Guaranteed', '1 Year Warranty on Genuine Spares', 'Free Re-visit If Issue Persists', 'No Warranty (Standard)'] }
    ],
    'IT Services & Web Development': [
        { key: 'itServiceType', label: 'IT & Software Specialization', type: 'select', options: ['Website Development & Design', 'Mobile App Development (iOS & Android)', 'E-Commerce Store Setup (Shopify/Woo)', 'Custom Software / CRM / ERP Development', 'SEO, SEM & Digital Marketing', 'UI/UX Design & Graphic Branding', 'Cloud, Server & DevOps Setup', 'Cybersecurity & Bug Fixing', 'Website Maintenance & AMC'] },
        { key: 'pricingModel', label: 'Project Pricing Model', type: 'select', options: ['Fixed Project Cost', 'Hourly Rate', 'Monthly Retainer / AMC', 'Milestone-Based'] },
        { key: 'salaryRange', label: 'Estimated Budget / Project Range', type: 'text', placeholder: 'e.g. ₹5,000 - ₹25,000 / ₹500/hr' },
        { key: 'techStack', label: 'Tech Stack / Platforms', type: 'text', placeholder: 'e.g. Next.js, React, Node.js, WordPress, Flutter, Python, PHP, AWS' },
        { key: 'deliveryTime', label: 'Estimated Delivery Time', type: 'select', options: ['24 - 48 Hours (Express)', '3 - 7 Days', '1 - 2 Weeks', '1 Month', 'Custom Milestone'] }
    ],
    'Education': [
        { key: 'educationType', label: 'Course / Tuition Category', type: 'select', options: ['School Tuition (Class 1-10)', 'Junior College / +2 (Science/Commerce/Arts)', 'Competitive Exam Prep (IIT-JEE / NEET / UPSC / SSC)', 'College / University Degree Classes', 'Spoken English & Foreign Languages', 'Coding, Software & Data Science Training', 'Music, Dance & Fine Arts Classes', 'Skill Training & Professional Certifications'] },
        { key: 'mode', label: 'Class / Learning Mode', type: 'select', options: ['Home Tutor (1-on-1 at Student Home)', 'Offline Classroom / Coaching Center', 'Online Live Classes (Zoom/Meet)', 'Hybrid (Online + Offline)'] },
        { key: 'salaryRange', label: 'Course Fee / Tuition Range', type: 'text', placeholder: 'e.g. ₹1,500 - ₹3,000 / Month or ₹15,000 Full Course' },
        { key: 'targetAudience', label: 'Target Students / Batch', type: 'text', placeholder: 'e.g. CBSE / ICSE / State Board Class 9-10 / Working Professionals' }
    ],
    'Tutorial & Classes': [
        { key: 'tutorialType', label: 'Tuition / Coaching Type', type: 'select', options: [
            'Home Tutor (1-on-1 Personalized Coaching at Student Home)',
            'Online 1-on-1 Live Tuition (Interactive Video Classes)',
            'Online Small Batch Group Tuition',
            'Coaching Institute / Tuition Center (Classroom)',
            'Crash Course / Board Exam Revision Batch',
            'Specialized Doubt Clearing / Remedial Coaching'
        ] },
        { key: 'subjectStream', label: 'Subjects / Stream Offered', type: 'text', placeholder: 'e.g. Mathematics, Physics, Chemistry, Biology, Accounts, Economics, Spoken English, Vedic Maths' },
        { key: 'targetGrade', label: 'Target Class / Standard', type: 'select', options: [
            'Class 1 to 5 (Primary School Foundation)',
            'Class 6 to 8 (Middle School All Subjects)',
            'Class 9 & 10 (Secondary / Board Exams - Math & Science)',
            'Class 11 & 12 (+2 Science - Physics/Chemistry/Math/Bio)',
            'Class 11 & 12 (+2 Commerce - Accounts/Economics/Math)',
            'Class 11 & 12 (+2 Arts / Humanities)',
            'IIT-JEE / NEET / NDA / CUET Foundation',
            'Govt Exams (Banking / SSC / Railways / OPSC / UPSC)',
            'College / University Degree (B.Tech / B.Sc / B.Com / BCA)',
            'Kids Coding, Abacus & Creative Arts',
            'All Classes & General Academics'
        ] },
        { key: 'boardCurriculum', label: 'Educational Board / Curriculum', type: 'select', options: [
            'CBSE Board',
            'ICSE / ISC Board',
            'Odisha State Board (BSE / CHSE)',
            'Maharashtra State Board (SSC / HSC)',
            'UP / Bihar / MP State Board',
            'IB / Cambridge / IGCSE (International)',
            'NIOS / Open Schooling',
            'All State & National Boards'
        ] },
        { key: 'feeModel', label: 'Fee Structure & Pricing Model', type: 'select', options: [
            'Monthly Tuition Fee per Student',
            'Hourly Rate (Per Class / Hour)',
            'Per Subject Monthly Fee',
            'Full Year / Complete Course Package',
            'Free Trial / Demo Class Available'
        ] },
        { key: 'salaryRange', label: 'Fee Range (₹ INR)', type: 'text', placeholder: 'e.g. ₹1,500 - ₹3,500 / Month or ₹300 - ₹500 / Hour' },
        { key: 'tutorExperience', label: 'Tutor Qualifications & Experience', type: 'text', placeholder: 'e.g. M.Sc Physics / B.Tech (NIT/IIT) / 8+ Years Experience in CBSE & NEET Coaching' },
        { key: 'classTimings', label: 'Batch Timings & Schedule', type: 'select', options: [
            'Flexible Timings (Morning & Evening Available)',
            'Evening Batches (4:00 PM - 8:00 PM)',
            'Morning Batches (6:00 AM - 9:00 AM)',
            'Weekend Only Batches (Saturday & Sunday)',
            'Daily Classes (Monday to Saturday)',
            'Alternate Days (3 Days/Week - MWF or TTS)'
        ] },
        { key: 'batchSize', label: 'Batch Size & Attention', type: 'select', options: [
            '1-on-1 Individual Attention Only',
            'Small Group (3 to 6 Students)',
            'Medium Group (8 to 15 Students)',
            'Large Coaching Batch (20+ Students)'
        ] },
        { key: 'studyMaterial', label: 'Study Support & Test Series', type: 'select', options: [
            'Weekly Mock Tests & Printed Chapter Notes Included',
            'Daily Practice Papers (DPP) & Doubt Clearing Sessions',
            'Previous 10 Years Solved Question Papers',
            'Regular Parent-Teacher Progress Reporting',
            'Custom Homework & School Exam Support'
        ] },
        { key: 'demoClass', label: 'Free Trial / Demo Class', type: 'select', options: [
            '✅ 1 Free Demo Class Available',
            '✅ 2 Days Free Trial Classes',
            'Free Demo Class on Request',
            'Direct Enrollment (No Demo)'
        ] }
    ],
    'Tutorial': [
        { key: 'tutorialType', label: 'Tuition / Coaching Type', type: 'select', options: [
            'Home Tutor (1-on-1 Personalized Coaching at Student Home)',
            'Online 1-on-1 Live Tuition (Interactive Video Classes)',
            'Online Small Batch Group Tuition',
            'Coaching Institute / Tuition Center (Classroom)',
            'Crash Course / Board Exam Revision Batch'
        ] },
        { key: 'subjectStream', label: 'Subjects / Stream Offered', type: 'text', placeholder: 'e.g. Mathematics, Physics, Chemistry, Biology, Accounts, Economics, Spoken English, Vedic Maths' },
        { key: 'targetGrade', label: 'Target Class / Standard', type: 'select', options: [
            'Class 1 to 5 (Primary School Foundation)',
            'Class 6 to 8 (Middle School All Subjects)',
            'Class 9 & 10 (Secondary / Board Exams - Math & Science)',
            'Class 11 & 12 (+2 Science - Physics/Chemistry/Math/Bio)',
            'Class 11 & 12 (+2 Commerce - Accounts/Economics/Math)',
            'IIT-JEE / NEET / NDA Foundation',
            'All Classes & General Academics'
        ] },
        { key: 'boardCurriculum', label: 'Educational Board / Curriculum', type: 'select', options: ['CBSE Board', 'ICSE / ISC Board', 'State Board', 'IB / Cambridge', 'All Boards'] },
        { key: 'feeModel', label: 'Fee Structure & Pricing Model', type: 'select', options: ['Monthly Tuition Fee per Student', 'Hourly Rate (Per Class / Hour)', 'Per Subject Monthly Fee', 'Full Year Package'] },
        { key: 'salaryRange', label: 'Fee Range (₹ INR)', type: 'text', placeholder: 'e.g. ₹1,500 - ₹3,500 / Month or ₹300 - ₹500 / Hour' },
        { key: 'tutorExperience', label: 'Tutor Qualifications & Experience', type: 'text', placeholder: 'e.g. M.Sc / B.Tech / 5+ Years Teaching Experience' },
        { key: 'classTimings', label: 'Batch Timings & Schedule', type: 'select', options: ['Flexible Timings', 'Evening Batches', 'Morning Batches', 'Weekend Batches', 'Daily Classes'] },
        { key: 'demoClass', label: 'Free Trial / Demo Class', type: 'select', options: ['✅ 1 Free Demo Class Available', '✅ 2 Days Free Trial Classes', 'Direct Enrollment'] }
    ],
    'Matrimony': [
        { key: 'profileFor', label: 'Profile Created For', type: 'select', options: ['Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Relative / Friend', 'Marriage Bureau / Matchmaker'] },
        { key: 'gender', label: 'Seeking Partner (Bride / Groom)', type: 'select', options: ['Bride (Seeking Female Match)', 'Groom (Seeking Male Match)'] },
        { key: 'age', label: 'Candidate Age (Years)', type: 'number', placeholder: 'e.g. 27' },
        { key: 'height', label: 'Candidate Height', type: 'select', options: [
            "4'8\" (142 cm)", "4'9\" (145 cm)", "4'10\" (147 cm)", "4'11\" (150 cm)",
            "5'0\" (152 cm)", "5'1\" (155 cm)", "5'2\" (157 cm)", "5'3\" (160 cm)",
            "5'4\" (163 cm)", "5'5\" (165 cm)", "5'6\" (168 cm)", "5'7\" (170 cm)",
            "5'8\" (173 cm)", "5'9\" (175 cm)", "5'10\" (178 cm)", "5'11\" (180 cm)",
            "6'0\" (183 cm)", "6'1\" (185 cm)", "6'2\" (188 cm)", "6'3\" (190 cm)", "6'4\"+ (193+ cm)"
        ] },
        { key: 'religion', label: 'Religion & Faith', type: 'select', options: ['Hindu', 'Muslim (Sunni)', 'Muslim (Shia)', 'Sikh', 'Christian (Catholic)', 'Christian (Protestant)', 'Jain (Digambar)', 'Jain (Shwetambar)', 'Buddhist', 'Parsi / Zoroastrian', 'Inter-Religion / Open'] },
        { key: 'casteGotra', label: 'Caste / Sub-Caste / Gotra', type: 'text', placeholder: 'e.g. Brahmin / Kashyap Gotra / Rajput / Agarwal / Caste No Bar' },
        { key: 'motherTongue', label: 'Mother Tongue / Native Language', type: 'select', options: ['Hindi', 'Odia', 'Bengali', 'Marathi', 'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Gujarati', 'Punjabi', 'Assamese', 'Urdu', 'Marwari', 'Maithili', 'Other'] },
        { key: 'maritalStatus', label: 'Current Marital Status', type: 'select', options: ['Never Married', 'Divorced', 'Widowed', 'Annulled', 'Awaiting Divorce'] },
        { key: 'highestEducation', label: 'Highest Educational Degree', type: 'select', options: [
            'B.Tech / BE / Computer Science',
            'MBA / PGDM / Management',
            'MBBS / MD / MS / BDS (Doctor)',
            'CA / CS / CFA / ICWA',
            'Civil Services / IAS / IPS / Govt Officer',
            'Master Degree (M.Sc / MA / M.Com / M.Tech)',
            'Bachelor Degree (B.Sc / BA / B.Com / BCA)',
            'Law / LLB / LLM',
            'Diploma / Polytechnic / Vocational',
            'Other Professional Degree'
        ] },
        { key: 'occupationSector', label: 'Profession & Employment Sector', type: 'select', options: [
            'Software Engineer / IT Professional',
            'Govt. / PSU / Central Govt Officer',
            'Bank Officer / Financial Analyst',
            'Doctor / Surgeon / Healthcare Specialist',
            'Chartered Accountant / Auditor',
            'Business Owner / Industrialist / Entrepreneur',
            'Professor / Lecturer / Teacher',
            'Defense / Armed Forces / Police Officer',
            'Civil / Mechanical / Electrical Engineer',
            'Lawyer / Legal Advocate',
            'Private Corporate / MNC Professional',
            'Artist / Designer / Media',
            'Homemaker / Not Working'
        ] },
        { key: 'annualIncome', label: 'Candidate Annual Income (INR)', type: 'select', options: [
            'Below ₹3 LPA',
            '₹3 - ₹5 LPA',
            '₹5 - ₹8 LPA',
            '₹8 - ₹12 LPA',
            '₹12 - ₹18 LPA',
            '₹18 - ₹25 LPA',
            '₹25 - ₹40 LPA',
            '₹40 - ₹60 LPA',
            '₹60 Lakh - ₹1 Crore+',
            'Prefer Not to Disclose'
        ] },
        { key: 'workLocation', label: 'Current City & Native Background', type: 'text', placeholder: 'e.g. Working in Bengaluru, Native family from Bhubaneswar, Odisha' },
        { key: 'lifestyleDiet', label: 'Diet & Lifestyle Habits', type: 'select', options: ['Strict Vegetarian', 'Eggetarian', 'Non-Vegetarian', 'Jain Vegetarian', 'Vegan', 'Occasional Non-Veg'] },
        { key: 'manglikHoroscope', label: 'Horoscope / Manglik Status', type: 'select', options: ['Non-Manglik', 'Manglik', 'Anshik / Partial Manglik', 'Horoscope Match Required', 'Horoscope Not Required / No Bar'] },
        
        // ── Preferred Partner Expectations ──
        { key: 'preferredAgeRange', label: '🎯 Preferred Partner Age Range', type: 'text', placeholder: 'e.g. 23 to 28 Years' },
        { key: 'preferredHeightRange', label: '🎯 Preferred Partner Height', type: 'text', placeholder: 'e.g. 5\'2" to 5\'8"' },
        { key: 'preferredEducationProfession', label: '🎯 Preferred Partner Education & Profession', type: 'text', placeholder: 'e.g. B.Tech / MBA / Doctor / Govt Employee / Software Engineer' },
        { key: 'preferredIncome', label: '🎯 Preferred Partner Income', type: 'select', options: ['No Specific Bar / Open', '₹5+ LPA', '₹10+ LPA', '₹15+ LPA', '₹20+ LPA', 'Working Professional Preferred', 'Homemaker Welcome'] },
        { key: 'preferredLocation', label: '🎯 Preferred Location / Relocation Openness', type: 'text', placeholder: 'e.g. Residing in Odisha / Metro Cities / Open to Relocate Abroad' },
        { key: 'familyValues', label: 'Family Type & Values', type: 'select', options: ['Traditional & Cultured', 'Moderate & Modern Values', 'Liberal & Progressive', 'Joint Family Background', 'Nuclear Family Background'] },
        { key: 'familyContact', label: 'Family Representative / Contact Note', type: 'text', placeholder: 'e.g. Parents / Elder Brother - Initial discussion with family only' }
    ],
    'Real Estate': [
        { key: 'propertyType', label: 'Property Type', type: 'select', options: ['Apartment / Flat', 'Independent House / Villa', 'Residential Plot / Land', 'Commercial Office / Shop', 'PG / Room Sharing', 'Agricultural Land'] },
        { key: 'listingType', label: 'Listing Purpose', type: 'select', options: ['For Sale', 'For Rent / Lease', 'PG / Hostel Sharing'] },
        { key: 'bedrooms', label: 'Bedrooms (BHK)', type: 'select', options: ['1 BHK', '2 BHK', '3 BHK', '4+ BHK', 'Studio / 1RK', 'N/A (Land / Shop)'] },
        { key: 'furnishing', label: 'Furnishing Status', type: 'select', options: ['Unfurnished', 'Semi-Furnished', 'Fully Furnished'] }
    ],
    'Vehicles': [
        { key: 'fuelType', label: 'Fuel Type', type: 'select', options: ['Petrol', 'Diesel', 'Electric', 'CNG', 'Hybrid'] },
        { key: 'year', label: 'Manufacturing Year', type: 'number', placeholder: 'e.g. 2021' },
        { key: 'kmDriven', label: 'KM Driven', type: 'number', placeholder: 'e.g. 35000' },
        { key: 'ownership', label: 'Ownership', type: 'select', options: ['1st Owner', '2nd Owner', '3rd Owner', '4th+ Owner'] }
    ],
    'Bikes & Scooters': [
        { key: 'fuelType', label: 'Vehicle Type / Fuel', type: 'select', options: ['Petrol Motorcycle', 'Petrol Scooter / Scooty', 'Electric Bike / EV Scooter', 'Bicycle'] },
        { key: 'year', label: 'Model Year', type: 'number', placeholder: 'e.g. 2022' },
        { key: 'kmDriven', label: 'KM Driven', type: 'number', placeholder: 'e.g. 15000' },
        { key: 'ownership', label: 'Ownership', type: 'select', options: ['1st Owner', '2nd Owner', '3rd Owner'] }
    ],
    'Mobiles': [
        { key: 'brand', label: 'Brand / Make', type: 'text', placeholder: 'e.g. Apple, Samsung, OnePlus, Xiaomi, Vivo' },
        { key: 'condition', label: 'Device Condition', type: 'select', options: ['Brand New (Sealed)', 'Like New / Mint', 'Good / Used', 'Fair / Working', 'Refurbished'] }
    ],
    'Electronics': [
        { key: 'deviceType', label: 'Device Category', type: 'select', options: ['Laptop', 'Desktop PC', 'TV / Display', 'Camera', 'Audio / Speaker', 'Gaming Console', 'Other Gadget'] },
        { key: 'brand', label: 'Brand / Model', type: 'text', placeholder: 'e.g. Dell, HP, Apple, Sony, LG' },
        { key: 'condition', label: 'Item Condition', type: 'select', options: ['Brand New (Sealed)', 'Like New / Mint', 'Good / Used', 'Fair / Working'] }
    ]
}

const SPEC_HEADER = '--- Category Specifications ---'

export function formatDescriptionWithSpecs(baseDesc: string, specs: Record<string, string>): string {
    const cleanBase = cleanDescriptionWithoutSpecs(baseDesc)
    const validEntries = Object.entries(specs).filter(([_, val]) => val && val.trim().length > 0)
    
    if (validEntries.length === 0) return cleanBase

    const specBlock = validEntries.map(([key, val]) => {
        // Find label if matched
        let label = key
        for (const cat of Object.keys(CATEGORY_SPEC_CONFIG)) {
            const field = CATEGORY_SPEC_CONFIG[cat].find(f => f.key === key)
            if (field) {
                label = field.label
                break
            }
        }
        return `${label}: ${val.trim()}`
    }).join('\n')

    return `${cleanBase}\n\n${SPEC_HEADER}\n${specBlock}`
}

export function cleanDescriptionWithoutSpecs(fullDesc: string): string {
    if (!fullDesc) return ''
    const idx = fullDesc.indexOf(SPEC_HEADER)
    if (idx !== -1) {
        return fullDesc.substring(0, idx).trim()
    }
    return fullDesc.trim()
}

export function parseCategorySpecs(fullDesc: string): Record<string, string> {
    if (!fullDesc) return {}
    const idx = fullDesc.indexOf(SPEC_HEADER)
    if (idx === -1) return {}

    const specSection = fullDesc.substring(idx + SPEC_HEADER.length).trim()
    const lines = specSection.split('\n')
    const result: Record<string, string> = {}

    for (const line of lines) {
        const colonIdx = line.indexOf(':')
        if (colonIdx !== -1) {
            const label = line.substring(0, colonIdx).trim()
            const val = line.substring(colonIdx + 1).trim()
            if (label && val) {
                result[label] = val
            }
        }
    }

    return result
}

export interface CategoryBulletTheme {
    groupName: string
    color: string
    softBg: string
    idleChipBg: string
    idleBadgeBg: string
    activeBg: string
    activeGradient: string
    activeTextColor: string
    activeGlow: string
    borderColor: string
    activeBorderColor: string
    idleMarker: string
    activeMarker: string
    textBullet: string
    starterMarker: string
    isCheckbox?: boolean
}

const KNOWN_BULLET_PREFIX_RE = /^(?:[◆◇●○☑☐▸◉◦❖✦▪▫•✓✔\-*])\s*/

export function isQuickTagSelected(description: string, tag: string): boolean {
    if (!description || !tag) return false
    const cleanTag = tag.trim().toLowerCase()
    if (!cleanTag) return false
    return description.toLowerCase().includes(cleanTag)
}

/**
 * Toggles a suggested helper line inside the description textarea:
 * - Adds it on its OWN new line prefixed with `textBullet` (e.g. `◆ 100% Clear Title & RERA Approved`)
 * - Removes that bullet line cleanly if clicked again while already active.
 */
export function toggleQuickTagBulletLine(
    description: string,
    tag: string,
    bulletSymbol: string
): { nextText: string; added: boolean } {
    const cleanTag = tag.trim()
    if (!cleanTag) return { nextText: description, added: false }

    const marker = (bulletSymbol || '•').trim()
    const tagLower = cleanTag.toLowerCase()

    // If already present, remove the matching bullet line (or inline phrase) cleanly
    if (isQuickTagSelected(description, cleanTag)) {
        const lines = description.split(/\r?\n/)
        const filteredLines: string[] = []
        let removedLine = false

        for (const line of lines) {
            const stripped = line.trim().replace(KNOWN_BULLET_PREFIX_RE, '').replace(/[.]+$/, '').trim()
            if (stripped.toLowerCase() === tagLower) {
                removedLine = true
                continue
            }
            filteredLines.push(line)
        }

        if (removedLine) {
            const rejoined = filteredLines
                .join('\n')
                .replace(/\n{3,}/g, '\n\n')
                .trim()
            return { nextText: rejoined, added: false }
        }

        // Fallback if tag was previously inserted inline inside a sentence
        const escaped = cleanTag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const inlineRegex = new RegExp(`(?:^|\\s*[.•◆●☑▸◉❖✦▪-]\\s*)${escaped}[.]?`, 'gi')
        const nextInline = description
            .replace(inlineRegex, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim()
        return { nextText: nextInline, added: false }
    }

    // Add as a clean standalone bullet line
    const formattedBulletLine = `${marker} ${cleanTag}`
    const trimmedExisting = description.replace(/\s+$/, '')

    if (!trimmedExisting.trim()) {
        return { nextText: formattedBulletLine, added: true }
    }

    const existingLines = trimmedExisting.split(/\r?\n/)
    const lastNonEmptyLine = [...existingLines].reverse().find(l => l.trim().length > 0) || ''
    const lastIsBulletLine = KNOWN_BULLET_PREFIX_RE.test(lastNonEmptyLine.trim())

    // Stack consecutive bullet points tightly line-by-line; leave 1 blank line after an intro paragraph
    const separator = lastIsBulletLine ? '\n' : '\n\n'
    return {
        nextText: `${trimmedExisting}${separator}${formattedBulletLine}`,
        added: true,
    }
}

export function getCategoryBulletTheme(category?: string): CategoryBulletTheme {
    const cat = (category || '').toLowerCase()

    // 1. Real Estate / Property / Rent / PG -> Rich Emerald Teal Diamonds
    if (cat.includes('real estate') || cat.includes('rent') || cat.includes('property') || cat.includes('pg')) {
        return {
            groupName: 'Property Highlights',
            color: '#0d9488',
            softBg: 'rgba(13, 148, 136, 0.07)',
            idleChipBg: 'rgba(13, 148, 136, 0.04)',
            idleBadgeBg: 'rgba(13, 148, 136, 0.14)',
            activeBg: '#0d9488',
            activeGradient: 'linear-gradient(135deg, #0d9488 0%, #059669 100%)',
            activeTextColor: '#ffffff',
            activeGlow: '0 4px 12px rgba(13, 148, 136, 0.32)',
            borderColor: 'rgba(13, 148, 136, 0.32)',
            activeBorderColor: '#059669',
            idleMarker: '◇',
            activeMarker: '✓',
            textBullet: '◆',
            starterMarker: '◆',
        }
    }

    // 2. Vehicles / Cars / Bikes & Scooters -> Royal Cobalt Blue Circles
    if (cat.includes('vehicle') || cat.includes('car') || cat.includes('bike') || cat.includes('scooter')) {
        return {
            groupName: 'Vehicle Condition Points',
            color: '#2563eb',
            softBg: 'rgba(37, 99, 235, 0.07)',
            idleChipBg: 'rgba(37, 99, 235, 0.04)',
            idleBadgeBg: 'rgba(37, 99, 235, 0.14)',
            activeBg: '#2563eb',
            activeGradient: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
            activeTextColor: '#ffffff',
            activeGlow: '0 4px 12px rgba(37, 99, 235, 0.32)',
            borderColor: 'rgba(37, 99, 235, 0.32)',
            activeBorderColor: '#1d4ed8',
            idleMarker: '○',
            activeMarker: '✓',
            textBullet: '●',
            starterMarker: '●',
        }
    }

    // 3. Mobiles / Electronics / Computers / Home Appliances -> Electric Indigo Checkboxes
    if (
        cat.includes('mobile') ||
        cat.includes('electronic') ||
        cat.includes('computer') ||
        cat.includes('appliance')
    ) {
        return {
            groupName: 'Device & Warranty Checklist',
            color: '#4f46e5',
            softBg: 'rgba(79, 70, 229, 0.07)',
            idleChipBg: 'rgba(79, 70, 229, 0.04)',
            idleBadgeBg: 'rgba(79, 70, 229, 0.14)',
            activeBg: '#4f46e5',
            activeGradient: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
            activeTextColor: '#ffffff',
            activeGlow: '0 4px 12px rgba(79, 70, 229, 0.32)',
            borderColor: 'rgba(79, 70, 229, 0.32)',
            activeBorderColor: '#4338ca',
            idleMarker: '☐',
            activeMarker: '☑',
            textBullet: '☑',
            starterMarker: '▪',
            isCheckbox: true,
        }
    }

    // 4. Jobs / Education / Tutorial & Classes -> Deep Violet-Amber Arrows
    if (cat.includes('job') || cat.includes('educat') || cat.includes('tutorial') || cat.includes('class')) {
        return {
            groupName: 'Role & Perks Points',
            color: '#7c3aed',
            softBg: 'rgba(124, 58, 237, 0.07)',
            idleChipBg: 'rgba(124, 58, 237, 0.04)',
            idleBadgeBg: 'rgba(124, 58, 237, 0.14)',
            activeBg: '#7c3aed',
            activeGradient: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
            activeTextColor: '#ffffff',
            activeGlow: '0 4px 12px rgba(124, 58, 237, 0.32)',
            borderColor: 'rgba(124, 58, 237, 0.32)',
            activeBorderColor: '#6d28d9',
            idleMarker: '▸',
            activeMarker: '✓',
            textBullet: '▸',
            starterMarker: '▸',
        }
    }

    // 5. Matrimony -> Warm Ruby Rose Diamonds
    if (cat.includes('matrimon')) {
        return {
            groupName: 'Profile Highlights',
            color: '#e11d48',
            softBg: 'rgba(225, 29, 72, 0.07)',
            idleChipBg: 'rgba(225, 29, 72, 0.04)',
            idleBadgeBg: 'rgba(225, 29, 72, 0.14)',
            activeBg: '#e11d48',
            activeGradient: 'linear-gradient(135deg, #e11d48 0%, #be123c 100%)',
            activeTextColor: '#ffffff',
            activeGlow: '0 4px 12px rgba(225, 29, 72, 0.3)',
            borderColor: 'rgba(225, 29, 72, 0.32)',
            activeBorderColor: '#be123c',
            idleMarker: '◇',
            activeMarker: '✓',
            textBullet: '❖',
            starterMarker: '❖',
        }
    }

    // 6. Pets / Agriculture & Farming -> Lush Forest Green Stars
    if (cat.includes('pet') || cat.includes('agricult') || cat.includes('farm')) {
        return {
            groupName: 'Key Care & Quality Points',
            color: '#15803d',
            softBg: 'rgba(21, 128, 61, 0.07)',
            idleChipBg: 'rgba(21, 128, 61, 0.04)',
            idleBadgeBg: 'rgba(21, 128, 61, 0.14)',
            activeBg: '#16a34a',
            activeGradient: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
            activeTextColor: '#ffffff',
            activeGlow: '0 4px 12px rgba(22, 163, 74, 0.3)',
            borderColor: 'rgba(22, 163, 74, 0.32)',
            activeBorderColor: '#15803d',
            idleMarker: '✧',
            activeMarker: '✓',
            textBullet: '✦',
            starterMarker: '✦',
        }
    }

    // 7. Services / IT / Commercial -> Ocean Cyan Rings
    if (cat.includes('service') || cat.includes('it ') || cat.includes('commercial')) {
        return {
            groupName: 'Service Trust Points',
            color: '#0284c7',
            softBg: 'rgba(2, 132, 199, 0.07)',
            idleChipBg: 'rgba(2, 132, 199, 0.04)',
            idleBadgeBg: 'rgba(2, 132, 199, 0.14)',
            activeBg: '#0284c7',
            activeGradient: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
            activeTextColor: '#ffffff',
            activeGlow: '0 4px 12px rgba(2, 132, 199, 0.32)',
            borderColor: 'rgba(2, 132, 199, 0.32)',
            activeBorderColor: '#0369a1',
            idleMarker: '◦',
            activeMarker: '✓',
            textBullet: '◉',
            starterMarker: '◉',
        }
    }

    // 8. Furniture / Fashion / General -> Warm Saffron Coral Squares
    return {
        groupName: 'Suggested Seller Points',
        color: '#ea580c',
        softBg: 'rgba(234, 88, 12, 0.07)',
        idleChipBg: 'rgba(234, 88, 12, 0.04)',
        idleBadgeBg: 'rgba(234, 88, 12, 0.14)',
        activeBg: '#ea580c',
        activeGradient: 'linear-gradient(135deg, #f97316 0%, #dc2626 100%)',
        activeTextColor: '#ffffff',
        activeGlow: '0 4px 12px rgba(234, 88, 12, 0.3)',
        borderColor: 'rgba(234, 88, 12, 0.32)',
        activeBorderColor: '#dc2626',
        idleMarker: '▫',
        activeMarker: '✓',
        textBullet: '▪',
        starterMarker: '▪',
        isCheckbox: true,
    }
}

export const CATEGORY_QUICK_TAGS: Record<string, string[]> = {
    'Jobs': [
        'Immediate Joining / Urgent Hiring',
        'Timely Monthly Salary & Performance Bonus',
        'PF + ESIC Health Insurance Included',
        'Work From Home (100% Remote Option)',
        'Freshers Welcome (0 Experience)',
        'Free Food & Accommodation Provided',
        'Travel Allowance (TA/DA) Included',
        'Career Growth & Promotion Path',
        'Direct Walk-in / Same Day Selection',
        'Fixed Day Shift (5 Days Working)',
        'Minimum 10th/12th/Graduate Pass Required',
        'Full-Time Permanent Position'
    ],
    'Services': [
        '2-Hour Express Doorstep Service',
        '30-Day Service Guarantee / Warranty',
        'Background-Verified & Trained Technicians',
        'Transparent Fixed Pricing (No Hidden Cost)',
        'Free Inspection & Instant Quote on Call',
        '24x7 Emergency Availability',
        '100% Genuine Spare Parts & Tools',
        'Clean, Safe & Neat Workmanship',
        'Online UPI & Cash Payment Accepted'
    ],
    'Tutorial & Classes': [
        '1 Free Demo / Trial Class Available',
        '1-on-1 Individual Attention at Home',
        '8+ Years Experienced & Certified Faculty',
        'Chapter-wise Printed Notes & DPP Included',
        'Regular Parent-Teacher Progress Reporting',
        'Board Exam & Score Improvement Focus',
        'Flexible Morning & Evening Batches',
        'Special Doubt Clearing & Revision Sessions',
        'Practical & Concept-Oriented Teaching'
    ],
    'Tutorial': [
        '1 Free Demo / Trial Class Available',
        '1-on-1 Individual Attention at Home',
        'Experienced & Certified Subject Expert',
        'Chapter Notes & Mock Test Series',
        'Flexible Morning & Evening Batches',
        'Special Doubt Clearing Sessions'
    ],
    'Education': [
        'Free Demo Class / Trial Session',
        'Highly Experienced Subject Expert Faculty',
        'Complete Study Material & Test Series Included',
        'Small Batch Size for Focused Learning',
        'Interactive Online Live Classes',
        'Proven Track Record of Strong Results',
        'Certificate of Course Completion Provided',
        'Flexible Weekend & Evening Batches'
    ],
    'IT Services & Web Development': [
        'Fast Delivery & 100% Responsive Design',
        'Mobile-Friendly & SEO Optimized Code',
        '1 Year Free Bug-Fix & Maintenance Support',
        'Payment Gateway & WhatsApp Integration',
        'High Security, SSL & Cloud Deployment',
        'Modern UI/UX & Custom Branding'
    ],
    'Real Estate': [
        '100% Clear Title & RERA Approved',
        'Dedicated Car & Covered Bike Parking',
        'Vastu Compliant & Well-Ventilated',
        '24x7 Water Supply & Full Power Backup',
        'Near Metro Station / Main Highway',
        '24x7 Gated Security with CCTV Surveillance',
        'Bank Loan Approved from SBI / HDFC',
        'Modern Clubhouse, Gym & Kids Play Park',
        'Ready to Move / Immediate Possession',
        'Peaceful Green Society with Wide Roads'
    ],
    'Vehicles': [
        'Single Handed / 1st Owner Driven',
        'Full Service Record History at Showroom',
        'Comprehensive Insurance Valid',
        'Smooth Mileage & Engine Performance',
        'Scratchless & Clean Interior Condition',
        'Good All 4 Tyres & Healthy Battery',
        'Clear NOC, Transfer Papers & Valid PUC',
        '100% Non-Accidental & Non-Flooded',
        'Working AC & Touchscreen Music System'
    ],
    'Bikes & Scooters': [
        'Single Hand / 1st Owner Used',
        'Regular Company Serviced / Smooth Engine',
        'High Mileage (50-60+ kmpl)',
        'Original Paint & Neat Condition',
        'Good Tyres & Self Start Working Properly',
        'All Original Documents (RC, Insurance, PUC) Ready',
        'Slightly Negotiable on Spot'
    ],
    'Mobiles': [
        'Brand New Sealed Box / Mint Condition',
        'Official Brand Warranty Remaining',
        'Original Bill, Box & Accessories Included',
        'Strong Battery Health & All Sensors Working',
        'Original Fast Charger & Data Cable Included',
        'Scratchless / Tempered Glass Installed',
        'Open to Genuine Local Inspection'
    ],
    'Electronics': [
        'Excellent Working Condition / Fully Tested',
        'High Speed SSD & Smooth Multi-tasking RAM',
        'Long Battery Backup with Original Charger',
        'Company Warranty / Bill Available',
        'Original Box & Packing Available',
        'Minimal Usage / Neat Cosmetic Condition'
    ],
    'Home Appliances': [
        'Fast Cooling / Excellent Working Condition',
        '5-Star Energy Efficient / Low Power Use',
        'Compressor / Motor Warranty Valid',
        'Never Repaired / 100% Genuine Condition',
        'Easy Pickup & Loading Available',
        'Relocation Sale / Reasonable Price'
    ],
    'Matrimony': [
        'Cultured, Respectable & Educated Family',
        'Well-Settled Working Professional',
        'Own Residential Property & Good Family Roots',
        'Clean Horoscope / Non-Manglik Match',
        'Balanced Modern & Traditional Family Values',
        'Family-Oriented, Caring & Polite Nature',
        'Open to Relocate in India or Abroad'
    ],
    'Furniture': [
        'Solid Teak / Sheesham Wood Build',
        'Scratchless / Neat Home-Kept Condition',
        'Comfortable Cushioning & Clean Fabric',
        'Relocation / Flat Moving Sale',
        'Easy to Dismantle & Transport',
        'Slightly Negotiable for Genuine Buyers'
    ],
    'Fashion': [
        'Brand New with Original Tags',
        'Quality Fabric & Neat Stitching',
        'Unused / Worn Only Once',
        'Suitable for Weddings, Parties & Festivals',
        'Local Pickup or Courier Available'
    ],
    'Pets': [
        'Healthy Pure Breed Lineage',
        'Fully Vaccinated & Dewormed (Vet Card Ready)',
        'Friendly, Active & Playful Temperament',
        'Healthy Home Diet & Trained',
        'Looking for a Caring Family Home Only'
    ],
    'Agriculture & Farming': [
        'Heavy Duty & Field Tested Condition',
        'High Yield & Certified Quality',
        'Serviced with Genuine Parts',
        'Complete Ownership & Transfer Papers Ready',
        'Local Delivery / Loading Assistance Available'
    ],
    'Commercial Equipment': [
        'Heavy Duty Industrial Grade Machine',
        'Low Power Consumption & Steady Output',
        'Recently Serviced & Ready for Use',
        'Complete Invoices & Manuals Available',
        'Direct Site Inspection Welcome'
    ]
}

export function getQuickTagsForCategory(category?: string): string[] {
    if (!category) return [
        'Brand New & Unused',
        'Under Warranty / Guarantee',
        'Original Box & Bill Available',
        'Direct Owner Sale',
        'Price Slightly Negotiable',
        'Local Pickup Available',
        '100% Working Condition'
    ]

    if (CATEGORY_QUICK_TAGS[category]) {
        return CATEGORY_QUICK_TAGS[category]
    }

    for (const [key, tags] of Object.entries(CATEGORY_QUICK_TAGS)) {
        if (category.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(category.toLowerCase())) {
            return tags
        }
    }

    return [
        'Clean & Well-Maintained Condition',
        '100% Genuine & Working Properly',
        'Original Accessories Available',
        'Direct Sale — No Brokerage',
        'Slightly Negotiable for Genuine Buyers',
        'Local Inspection & Pickup Welcome'
    ]
}
