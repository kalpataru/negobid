export interface DistrictData {
    name: string
    cities: string[]
}

export interface StateData {
    name: string
    type?: 'State' | 'Union Territory'
    districts: DistrictData[]
    // Convenient flattened cities property for backward compatibility
    cities?: string[]
}

export interface AreaTypeOption {
    id: string
    label: string
    category: string
    icon: string
    description: string
    placeholder: string
}

export const ADMINISTRATIVE_AREA_TYPES: AreaTypeOption[] = [
    {
        id: 'city',
        label: 'City / Municipal Corporation',
        category: 'Urban',
        icon: '🏙️',
        description: 'Large city, smart city, or municipal corporation (Mahanagar Nigam)',
        placeholder: 'e.g. Bhubaneswar Municipal Corp, Cyber City, Indiranagar...'
    },
    {
        id: 'municipality',
        label: 'Municipality / Municipal Council (Nagar Palika)',
        category: 'Urban',
        icon: '🏛️',
        description: 'Municipal board, municipality, or council town',
        placeholder: 'e.g. Jatani Municipality, Puri Municipality, Barbil Municipality...'
    },
    {
        id: 'nac',
        label: 'NAC Area (Notified Area Council / Nagar Panchayat)',
        category: 'Urban / Semi-Urban',
        icon: '🏢',
        description: 'Notified area council, small town council or transition zone',
        placeholder: 'e.g. Tarbha NAC, Nimapada NAC, Pipili NAC, Polasara NAC...'
    },
    {
        id: 'town',
        label: 'Town / Tehsil / Taluk / Sub-Division',
        category: 'Semi-Urban',
        icon: '📍',
        description: 'Tehsil headquarter, taluk center, or sub-divisional town',
        placeholder: 'e.g. Banki Tehsil, Daspalla, Patnagarh, Athagarh...'
    },
    {
        id: 'block',
        label: 'Block / Development Block (CD Block)',
        category: 'Rural / Semi-Urban',
        icon: '🧱',
        description: 'Community development block or revenue circle',
        placeholder: 'e.g. Balianta Block, Betnoti Block, Hinjili Block, Khallikote Block...'
    },
    {
        id: 'panchayat',
        label: 'Gram Panchayat Area (Panchayat Samiti)',
        category: 'Rural',
        icon: '🏡',
        description: 'Gram panchayat office area or village cluster',
        placeholder: 'e.g. Badasahi GP, Mendhasal Gram Panchayat, Chandaka GP...'
    },
    {
        id: 'village',
        label: 'Village / Revenue Village / Mouza / Dehat',
        category: 'Rural',
        icon: '🌾',
        description: 'Rural village, revenue village, hamlet, or mouza',
        placeholder: 'e.g. Kantabada Village, Nuagaon, Rampur Revenue Village...'
    },
    {
        id: 'market',
        label: 'Market / Mandi / Haat / Sub-Market',
        category: 'Commercial',
        icon: '🛍️',
        description: 'Weekly haat, APMC mandi, grain/fish market, commercial center',
        placeholder: 'e.g. Unit-1 Daily Market, Cotton Mandi, APMC Yard, Haat Bazar...'
    },
    {
        id: 'zone_sector',
        label: 'Zone / Division / Ward / Sector / Phase',
        category: 'Urban Plan',
        icon: '🗺️',
        description: 'Planned residential sector, municipal ward, or phase',
        placeholder: 'e.g. Ward No. 12, Sector 15, Phase 2, North Division...'
    },
    {
        id: 'industrial',
        label: 'Industrial Zone / MIDC / Estate / Special Zone',
        category: 'Commercial',
        icon: '🏭',
        description: 'Industrial development estate (MIDC, GIDC, RIICO, IDCO, KIADB)',
        placeholder: 'e.g. Chandaka Industrial Estate, Peenya, Manesar IMT, Bhosari...'
    },
    {
        id: 'rural_area',
        label: 'Rural Area / Farm / Countryside',
        category: 'Rural',
        icon: '🏞️',
        description: 'Agricultural farmland, coastal belt, forest periphery, or rural outpost',
        placeholder: 'e.g. Riverbank Belt, Forest Colony, Hill Outpost...'
    }
]

export const indianStates: StateData[] = [
    {
        name: 'Andhra Pradesh',
        type: 'State',
        districts: [
            { name: 'Visakhapatnam', cities: ['Visakhapatnam', 'Anakapalle', 'Bheemunipatnam', 'Gajuwaka'] },
            { name: 'NTR (Vijayawada)', cities: ['Vijayawada', 'Nandigama', 'Jaggayyapeta', 'Tiruvuru'] },
            { name: 'Guntur', cities: ['Guntur', 'Tenali', 'Mangalagiri', 'Ponnur'] },
            { name: 'Nellore (SPSR)', cities: ['Nellore', 'Kavali', 'Gudur', 'Atmakur'] },
            { name: 'Kurnool', cities: ['Kurnool', 'Adoni', 'Yemmiganur', 'Dhone'] },
            { name: 'Tirupati', cities: ['Tirupati', 'Srikalahasti', 'Gudur', 'Sullurpeta', 'Puttur'] },
            { name: 'East Godavari (Rajahmundry)', cities: ['Rajahmundry', 'Kakinada', 'Samalkot', 'Anaparthi'] },
            { name: 'Ananthapuramu', cities: ['Anantapur', 'Dharmavaram', 'Guntakal', 'Tadipatri'] },
            { name: 'Chittoor', cities: ['Chittoor', 'Madanapalle', 'Punganur', 'Palamaner'] },
            { name: 'YSR Kadapa', cities: ['Kadapa', 'Proddatur', 'Rayachoti', 'Pulivendula'] },
            { name: 'Krishna (Machilipatnam)', cities: ['Machilipatnam', 'Gudivada', 'Pedana'] },
            { name: 'Srikakulam', cities: ['Srikakulam', 'Palasa', 'Amadalavalasa'] },
            { name: 'Vizianagaram', cities: ['Vizianagaram', 'Bobbili', 'Parvathipuram'] },
            { name: 'Prakasam (Ongole)', cities: ['Ongole', 'Chirala', 'Markapur', 'Kandukur'] },
            { name: 'Eluru', cities: ['Eluru', 'Jangareddigudem', 'Nuzvid'] },
            { name: 'West Godavari (Bhimavaram)', cities: ['Bhimavaram', 'Tadepalligudem', 'Tanuku', 'Palakollu'] }
        ]
    },
    {
        name: 'Arunachal Pradesh',
        type: 'State',
        districts: [
            { name: 'Papum Pare', cities: ['Itanagar', 'Naharlagun', 'Yupia', 'Doimukh'] },
            { name: 'Tawang', cities: ['Tawang', 'Lumla', 'Jang'] },
            { name: 'East Siang', cities: ['Pasighat', 'Ruksin', 'Mebo'] },
            { name: 'Changlang', cities: ['Changlang', 'Jairampur', 'Miao', 'Bordumsa'] },
            { name: 'West Kameng', cities: ['Bomdila', 'Dirang', 'Bhalukpong'] },
            { name: 'Namsai', cities: ['Namsai', 'Chowkham'] },
            { name: 'Lower Subansiri', cities: ['Ziro', 'Hapoli'] }
        ]
    },
    {
        name: 'Assam',
        type: 'State',
        districts: [
            { name: 'Kamrup Metropolitan', cities: ['Guwahati', 'Dispur', 'North Guwahati', 'Maligaon'] },
            { name: 'Cachar', cities: ['Silchar', 'Lakhipur', 'Sonai'] },
            { name: 'Dibrugarh', cities: ['Dibrugarh', 'Naharkatia', 'Chabua', 'Duliajan'] },
            { name: 'Jorhat', cities: ['Jorhat', 'Mariani', 'Titabor'] },
            { name: 'Nagaon', cities: ['Nagaon', 'Hojai', 'Lanka', 'Dhing'] },
            { name: 'Kamrup', cities: ['Rangia', 'Palasbari', 'Boko', 'Hajo'] },
            { name: 'Tinsukia', cities: ['Tinsukia', 'Digboi', 'Margherita', 'Doomdooma'] },
            { name: 'Sonitpur', cities: ['Tezpur', 'Dhekiajuli', 'Jamugurihat'] },
            { name: 'Bongaigaon', cities: ['Bongaigaon', 'Abhayapuri'] },
            { name: 'Sivasagar', cities: ['Sivasagar', 'Nazira', 'Demow'] },
            { name: 'Golaghat', cities: ['Golaghat', 'Dergaon', 'Numaligarh'] },
            { name: 'Barpeta', cities: ['Barpeta', 'Howly', 'Pathsala'] }
        ]
    },
    {
        name: 'Bihar',
        type: 'State',
        districts: [
            { name: 'Patna', cities: ['Patna', 'Danapur', 'Phulwari Sharif', 'Bihta', 'Patna Sahib', 'Fatuha', 'Masaurhi'] },
            { name: 'Gaya', cities: ['Gaya', 'Bodh Gaya', 'Sherghati', 'Tekari'] },
            { name: 'Bhagalpur', cities: ['Bhagalpur', 'Naugachhia', 'Sultanganj', 'Kahalgaon'] },
            { name: 'Muzaffarpur', cities: ['Muzaffarpur', 'Kanti', 'Motipur', 'Marwan'] },
            { name: 'Darbhanga', cities: ['Darbhanga', 'Benipur', 'Hayaghat'] },
            { name: 'Purnia', cities: ['Purnia', 'Kasba', 'Banmankhi'] },
            { name: 'Rohtas', cities: ['Sasaram', 'Dehri', 'Vikramganj'] },
            { name: 'Nalanda', cities: ['Bihar Sharif', 'Rajgir', 'Nalanda', 'Hilsa'] },
            { name: 'Vaishali', cities: ['Hajipur', 'Mahanar', 'Lalganj'] },
            { name: 'Begusarai', cities: ['Begusarai', 'Barauni', 'Teghra'] },
            { name: 'Samastipur', cities: ['Samastipur', 'Dalsinghsarai', 'Rosera'] },
            { name: 'Saran (Chhapra)', cities: ['Chhapra', 'Sonepur', 'Revelganj'] },
            { name: 'Katihar', cities: ['Katihar', 'Manihari', 'Barsoi'] },
            { name: 'Bhojpur (Arrah)', cities: ['Arrah', 'Jagdispur', 'Piro'] },
            { name: 'West Champaran', cities: ['Bettiah', 'Bagaha', 'Narkatiaganj'] },
            { name: 'East Champaran', cities: ['Motihari', 'Raxaul', 'Chakia', 'Dhaka'] }
        ]
    },
    {
        name: 'Chhattisgarh',
        type: 'State',
        districts: [
            { name: 'Raipur', cities: ['Raipur', 'Nava Raipur', 'Abhanpur', 'Tilda Newra'] },
            { name: 'Durg', cities: ['Bhilai', 'Durg', 'Patan', 'Kumhari'] },
            { name: 'Bilaspur', cities: ['Bilaspur', 'Kota', 'Takhatpur', 'Bilha'] },
            { name: 'Korba', cities: ['Korba', 'Katghora', 'Dipka'] },
            { name: 'Rajnandgaon', cities: ['Rajnandgaon', 'Dongargarh', 'Khairagarh'] },
            { name: 'Bastar', cities: ['Jagdalpur', 'Bastar'] },
            { name: 'Surguja', cities: ['Ambikapur', 'Sitapur'] },
            { name: 'Raigarh', cities: ['Raigarh', 'Kharsia', 'Sarangarh'] },
            { name: 'Dhamtari', cities: ['Dhamtari', 'Kurud'] }
        ]
    },
    {
        name: 'Goa',
        type: 'State',
        districts: [
            { name: 'North Goa', cities: ['Panaji', 'Mapusa', 'Bicholim', 'Ponda', 'Pernem', 'Calangute', 'Candolim', 'Arpora'] },
            { name: 'South Goa', cities: ['Margao', 'Vasco da Gama', 'Curchorem', 'Quepem', 'Canacona', 'Colva', 'Benaulim'] }
        ]
    },
    {
        name: 'Gujarat',
        type: 'State',
        districts: [
            { name: 'Ahmedabad', cities: ['Ahmedabad', 'Sanand', 'Bavla', 'Dholka', 'Bodal', 'Daskroi'] },
            { name: 'Surat', cities: ['Surat', 'Bardoli', 'Kamrej', 'Mandvi', 'Olpad'] },
            { name: 'Vadodara', cities: ['Vadodara', 'Dabhoi', 'Padra', 'Karjan', 'Savli'] },
            { name: 'Rajkot', cities: ['Rajkot', 'Gondal', 'Jetpur', 'Dhoraji', 'Morbi'] },
            { name: 'Bhavnagar', cities: ['Bhavnagar', 'Palitana', 'Mahuva', 'Shihor'] },
            { name: 'Kutch', cities: ['Bhuj', 'Gandhidham', 'Anjar', 'Mandvi', 'Mundra'] },
            { name: 'Gandhinagar', cities: ['Gandhinagar', 'Kalol', 'Mansa', 'Dehgam'] },
            { name: 'Jamnagar', cities: ['Jamnagar', 'Dhrol', 'Jodiya'] },
            { name: 'Junagadh', cities: ['Junagadh', 'Keshod', 'Manavadar'] },
            { name: 'Anand', cities: ['Anand', 'Nadiad', 'Khambhat', 'Petlad', 'Umreth'] },
            { name: 'Bharuch', cities: ['Bharuch', 'Ankleshwar', 'Jambusar'] },
            { name: 'Navsari', cities: ['Navsari', 'Gandevi', 'Chikhli'] },
            { name: 'Valsad', cities: ['Valsad', 'Vapi', 'Pardi', 'Umbergaon'] },
            { name: 'Mehsana', cities: ['Mehsana', 'Unjha', 'Visnagar', 'Kadi'] },
            { name: 'Porbandar', cities: ['Porbandar', 'Ranavav'] }
        ]
    },
    {
        name: 'Haryana',
        type: 'State',
        districts: [
            { name: 'Gurugram', cities: ['Gurugram', 'Manesar', 'Sohna', 'Pataudi', 'Farrukhnagar'] },
            { name: 'Faridabad', cities: ['Faridabad', 'Ballabhgarh', 'Old Faridabad'] },
            { name: 'Panipat', cities: ['Panipat', 'Samalkha', 'Israna'] },
            { name: 'Ambala', cities: ['Ambala', 'Ambala Cantt', 'Naraingarh', 'Barara'] },
            { name: 'Karnal', cities: ['Karnal', 'Gharaunda', 'Taraori', 'Assandh'] },
            { name: 'Hisar', cities: ['Hisar', 'Hansi', 'Barwala', 'Narnaund'] },
            { name: 'Sonipat', cities: ['Sonipat', 'Ganaur', 'Gohana', 'Kharkhoda'] },
            { name: 'Panchkula', cities: ['Panchkula', 'Kalka', 'Pinjore'] },
            { name: 'Rohtak', cities: ['Rohtak', 'Meham', 'Sampla'] },
            { name: 'Jhajjar', cities: ['Bahadurgarh', 'Jhajjar', 'Beri'] },
            { name: 'Kurukshetra', cities: ['Thanesar (Kurukshetra)', 'Pehowa', 'Shahbad'] },
            { name: 'Yamunanagar', cities: ['Yamunanagar', 'Jagadhri', 'Radaur'] },
            { name: 'Rewari', cities: ['Rewari', 'Bawal', 'Dharuhera'] },
            { name: 'Bhiwani', cities: ['Bhiwani', 'Charkhi Dadri', 'Tosham'] },
            { name: 'Sirsa', cities: ['Sirsa', 'Dabwali', 'Ellenabad'] }
        ]
    },
    {
        name: 'Himachal Pradesh',
        type: 'State',
        districts: [
            { name: 'Shimla', cities: ['Shimla', 'Rampur', 'Rohru', 'Theog', 'Kufri'] },
            { name: 'Kullu', cities: ['Manali', 'Kullu', 'Bhuntar', 'Naggar'] },
            { name: 'Kangra', cities: ['Dharamshala', 'Palampur', 'Kangra', 'Nurpur'] },
            { name: 'Solan', cities: ['Solan', 'Baddi', 'Nalagarh', 'Kasauli', 'Parwanoo'] },
            { name: 'Mandi', cities: ['Mandi', 'Sundernagar', 'Jogindernagar'] },
            { name: 'Chamba', cities: ['Dalhousie', 'Chamba', 'Khajjiar'] },
            { name: 'Una', cities: ['Una', 'Amb', 'Bangana'] },
            { name: 'Hamirpur', cities: ['Hamirpur', 'Nadaun', 'Sujanpur'] },
            { name: 'Sirmaur', cities: ['Nahan', 'Paonta Sahib'] }
        ]
    },
    {
        name: 'Jharkhand',
        type: 'State',
        districts: [
            { name: 'Ranchi', cities: ['Ranchi', 'Kanke', 'Bundu', 'Nagri'] },
            { name: 'East Singhbhum', cities: ['Jamshedpur', 'Ghatshila', 'Musabani'] },
            { name: 'Dhanbad', cities: ['Dhanbad', 'Jharia', 'Katras', 'Nirsa', 'Chirkunda'] },
            { name: 'Bokaro', cities: ['Bokaro Steel City', 'Chas', 'Phusro', 'Bermo'] },
            { name: 'Hazaribagh', cities: ['Hazaribagh', 'Barhi', 'Ichak'] },
            { name: 'Deoghar', cities: ['Deoghar', 'Madhupur'] },
            { name: 'Giridih', cities: ['Giridih', 'Dumri'] },
            { name: 'Ramgarh', cities: ['Ramgarh Cantonment', 'Patratu'] },
            { name: 'Dumka', cities: ['Dumka', 'Basukinath'] }
        ]
    },
    {
        name: 'Karnataka',
        type: 'State',
        districts: [
            { name: 'Bengaluru Urban', cities: ['Bengaluru', 'Yelahanka', 'Kengeri', 'Whitefield', 'Electronic City', 'Hebbal', 'Marathahalli', 'Jayanagar', 'Koramanagala', 'Indiranagar'] },
            { name: 'Bengaluru Rural', cities: ['Devanahalli', 'Doddaballapura', 'Hosakote', 'Nelamangala'] },
            { name: 'Mysuru', cities: ['Mysuru', 'Nanjangud', 'Hunsur', 'KR Nagar'] },
            { name: 'Dakshina Kannada', cities: ['Mangaluru', 'Puttur', 'Bantwal', 'Belthangady', 'Sulya'] },
            { name: 'Dharwad', cities: ['Hubballi', 'Dharwad', 'Navalgund'] },
            { name: 'Belagavi', cities: ['Belagavi', 'Gokak', 'Chikkodi', 'Bailhongal'] },
            { name: 'Udupi', cities: ['Udupi', 'Manipal', 'Kundapura', 'Karkala'] },
            { name: 'Kalaburagi', cities: ['Kalaburagi', 'Sedam', 'Chincholi'] },
            { name: 'Ballari', cities: ['Ballari', 'Sandur', 'Siruguppa'] },
            { name: 'Vijayanagara', cities: ['Hosapete (Hampi)', 'Harapanahalli'] },
            { name: 'Shivamogga', cities: ['Shivamogga', 'Bhadravathi', 'Sagara'] },
            { name: 'Tumakuru', cities: ['Tumakuru', 'Tiptur', 'Sira', 'Madhugiri'] },
            { name: 'Davanagere', cities: ['Davanagere', 'Harihar'] },
            { name: 'Kodagu', cities: ['Madikeri', 'Virajpet', 'Somwarpet'] },
            { name: 'Hassan', cities: ['Hassan', 'Arsikere', 'Channarayapatna'] }
        ]
    },
    {
        name: 'Kerala',
        type: 'State',
        districts: [
            { name: 'Thiruvananthapuram', cities: ['Thiruvananthapuram', 'Neyyattinkara', 'Attingal', 'Varkala', 'Kazhakkoottam'] },
            { name: 'Ernakulam', cities: ['Kochi', 'Aluva', 'Muvattupuzha', 'Angamaly', 'Kalamassery', 'Perumbavoor', 'Tripunithura'] },
            { name: 'Kozhikode', cities: ['Kozhikode', 'Vatakara', 'Koyilandy', 'Ramanattukara'] },
            { name: 'Thrissur', cities: ['Thrissur', 'Chalakudy', 'Guruvayur', 'Irinjalakuda', 'Kunnamkulam'] },
            { name: 'Kannur', cities: ['Kannur', 'Thalassery', 'Payyanur', 'Taliparamba'] },
            { name: 'Kottayam', cities: ['Kottayam', 'Changanassery', 'Pala', 'Ettumanoor'] },
            { name: 'Kollam', cities: ['Kollam', 'Karunagappally', 'Punalur', 'Kottarakkara'] },
            { name: 'Alappuzha', cities: ['Alappuzha', 'Cherthala', 'Kayamkulam', 'Chengannur'] },
            { name: 'Palakkad', cities: ['Palakkad', 'Ottapalam', 'Shornur', 'Chittur'] },
            { name: 'Malappuram', cities: ['Malappuram', 'Manjeri', 'Perinthalmanna', 'Tirur', 'Ponnani'] },
            { name: 'Idukki', cities: ['Munnar', 'Thodupuzha', 'Kattappana'] },
            { name: 'Wayanad', cities: ['Kalpetta', 'Sulthan Bathery', 'Mananthavady'] },
            { name: 'Kasaragod', cities: ['Kasaragod', 'Kanhangad'] }
        ]
    },
    {
        name: 'Madhya Pradesh',
        type: 'State',
        districts: [
            { name: 'Bhopal', cities: ['Bhopal', 'Berasia', 'Kolar'] },
            { name: 'Indore', cities: ['Indore', 'Mhow (Dr. Ambedkar Nagar)', 'Depalpur', 'Sanwer'] },
            { name: 'Gwalior', cities: ['Gwalior', 'Dabra', 'Bhitarwar'] },
            { name: 'Jabalpur', cities: ['Jabalpur', 'Sihora', 'Patan'] },
            { name: 'Ujjain', cities: ['Ujjain', 'Nagda', 'Khachrod', 'Mahidpur'] },
            { name: 'Rewa', cities: ['Rewa', 'Mauganj', 'Govindgarh'] },
            { name: 'Sagar', cities: ['Sagar', 'Bina', 'Khurai'] },
            { name: 'Satna', cities: ['Satna', 'Maihar', 'Nagod'] },
            { name: 'Ratlam', cities: ['Ratlam', 'Jaora', 'Alot'] },
            { name: 'Chhindwara', cities: ['Chhindwara', 'Pandhurna', 'Sausar'] },
            { name: 'Dewas', cities: ['Dewas', 'Sonkatch', 'Bagli'] },
            { name: 'Vidisha', cities: ['Vidisha', 'Basoda', 'Sironj'] }
        ]
    },
    {
        name: 'Maharashtra',
        type: 'State',
        districts: [
            { name: 'Mumbai City & Suburban', cities: ['Mumbai', 'Andheri', 'Bandra', 'Borivali', 'Dadar', 'Kurla', 'Ghatkopar', 'Juhu', 'Powai', 'Chembur', 'Malad', 'Kandivali'] },
            { name: 'Thane', cities: ['Thane', 'Kalyan-Dombivli', 'Navi Mumbai', 'Bhiwandi', 'Mira-Bhayandar', 'Ulhasnagar', 'Badlapur', 'Ambernath'] },
            { name: 'Pune', cities: ['Pune', 'Pimpri-Chinchwad', 'Baramati', 'Lonavala', 'Shirur', 'Hinganghat', 'Chakan', 'Hadapsar', 'Hinjawadi'] },
            { name: 'Nagpur', cities: ['Nagpur', 'Kamptee', 'Umred', 'Katol'] },
            { name: 'Nashik', cities: ['Nashik', 'Malegaon', 'Sinnar', 'Igatpuri', 'Ozar'] },
            { name: 'Chhatrapati Sambhajinagar (Aurangabad)', cities: ['Chhatrapati Sambhajinagar', 'Paithan', 'Sillod', 'Vaijapur'] },
            { name: 'Palghar', cities: ['Vasai-Virar', 'Palghar', 'Dahanu', 'Nalasopara', 'Boisar'] },
            { name: 'Raigad', cities: ['Panvel', 'Kharghar', 'Alibag', 'Mahad', 'Karjat', 'Pen'] },
            { name: 'Kolhapur', cities: ['Kolhapur', 'Ichalkaranji', 'Kagal', 'Jaysingpur'] },
            { name: 'Solapur', cities: ['Solapur', 'Pandharpur', 'Barshi'] },
            { name: 'Satara', cities: ['Satara', 'Karad', 'Wai', 'Mahabaleshwar'] },
            { name: 'Sangli', cities: ['Sangli', 'Miraj', 'Islampur'] },
            { name: 'Amravati', cities: ['Amravati', 'Achalpur', 'Warud'] },
            { name: 'Akola', cities: ['Akola', 'Akot', 'Murtizapur'] },
            { name: 'Latur', cities: ['Latur', 'Udgir', 'Ausa'] },
            { name: 'Nanded', cities: ['Nanded', 'Degloor', 'Kinwat'] },
            { name: 'Ahmednagar', cities: ['Ahmednagar', 'Rahuri', 'Shirdi', 'Sangamner'] },
            { name: 'Jalgaon', cities: ['Jalgaon', 'Bhusawal', 'Chalisgaon'] }
        ]
    },
    {
        name: 'Manipur',
        type: 'State',
        districts: [
            { name: 'Imphal East & West', cities: ['Imphal', 'Porompat', 'Lamphelpat'] },
            { name: 'Thoubal', cities: ['Thoubal', 'Kakching', 'Lilong'] },
            { name: 'Churachandpur', cities: ['Churachandpur'] },
            { name: 'Bishnupur', cities: ['Bishnupur', 'Moirang'] }
        ]
    },
    {
        name: 'Meghalaya',
        type: 'State',
        districts: [
            { name: 'East Khasi Hills', cities: ['Shillong', 'Pynursla', 'Cherrapunji (Sohra)', 'Mawsynram'] },
            { name: 'West Garo Hills', cities: ['Tura', 'Phulbari'] },
            { name: 'Ri-Bhoi', cities: ['Nongpoh', 'Byrnihat'] },
            { name: 'West Jaintia Hills', cities: ['Jowai'] }
        ]
    },
    {
        name: 'Mizoram',
        type: 'State',
        districts: [
            { name: 'Aizawl', cities: ['Aizawl', 'Darlawn', 'Sairang'] },
            { name: 'Lunglei', cities: ['Lunglei'] },
            { name: 'Champhai', cities: ['Champhai'] },
            { name: 'Kolasib', cities: ['Kolasib', 'Vairengte'] }
        ]
    },
    {
        name: 'Nagaland',
        type: 'State',
        districts: [
            { name: 'Kohima', cities: ['Kohima', 'Tseminyu'] },
            { name: 'Dimapur', cities: ['Dimapur', 'Chümoukedima', 'Niuland'] },
            { name: 'Mokokchung', cities: ['Mokokchung'] },
            { name: 'Wokha', cities: ['Wokha'] },
            { name: 'Tuensang', cities: ['Tuensang'] }
        ]
    },
    {
        name: 'Odisha',
        type: 'State',
        districts: [
            { name: 'Khurda', cities: ['Bhubaneswar (BMC)', 'Jatani Municipality', 'Khurda Municipality', 'Balianta', 'Balipatna', 'Begunia', 'Bolagarh', 'Banapur NAC', 'Balugaon NAC', 'Chandaka'] },
            { name: 'Cuttack', cities: ['Cuttack (CMC)', 'Choudwar Municipality', 'Athagarh NAC', 'Banki NAC', 'Tangi-Choudwar', 'Salepur', 'Mahanga', 'Niali', 'Badamba', 'Narasinghpur', 'Baranga'] },
            { name: 'Puri', cities: ['Puri Municipality', 'Konark NAC', 'Nimapada NAC', 'Pipili NAC', 'Satyabadi (Sakshigopal)', 'Brahmagiri', 'Kakatpur', 'Gop', 'Delanga', 'Krushnaprasad'] },
            { name: 'Ganjam', cities: ['Berhampur (BeMC)', 'Chhatrapur NAC', 'Hinjilicut Municipality', 'Bhanjanagar NAC', 'Aska NAC', 'Ganjam NAC', 'Bellaguntha NAC', 'Buguda NAC', 'Digapahandi NAC', 'Kabisuryanagar NAC', 'Khallikote NAC', 'Kodala NAC', 'Polasara NAC', 'Purusottampur NAC', 'Surada NAC', 'Gopalpur NAC'] },
            { name: 'Balasore', cities: ['Balasore Municipality', 'Jaleswar Municipality', 'Soro Municipality', 'Nilagiri NAC', 'Basta', 'Bahanaga', 'Remuna NAC', 'Baliapal', 'Simulia'] },
            { name: 'Bhadrak', cities: ['Bhadrak Municipality', 'Basudevpur Municipality', 'Chandbali NAC', 'Dhamnagar NAC', 'Dhamra Port Area', 'Bhandaripokhari', 'Bonth', 'Tihidi'] },
            { name: 'Mayurbhanj', cities: ['Baripada Municipality', 'Rairangpur Municipality', 'Karanjia NAC', 'Udala NAC', 'Betnoti', 'Badasahi', 'Jashipur', 'Morada', 'Bangiriposi'] },
            { name: 'Keonjhar (Kendujhar)', cities: ['Keonjhar Municipality', 'Barbil Municipality', 'Joda Municipality', 'Anandapur Municipality', 'Champua NAC', 'Ghashipura', 'Telkoi', 'Ghatgaon'] },
            { name: 'Jajpur', cities: ['Jajpur Town Municipality', 'Jajpur Road (Vyasanagar Municipality)', 'Kalinga Nagar Industrial Area', 'Chandikhol', 'Dharmasala', 'Bari', 'Binjharpur', 'Sukinda'] },
            { name: 'Kendrapara', cities: ['Kendrapara Municipality', 'Pattamundai Municipality', 'Aul', 'Rajkanika', 'Rajnagar (Bhitarkanika)', 'Derabish', 'Mahakalapada', 'Marsaghai'] },
            { name: 'Jagatsinghpur', cities: ['Jagatsinghpur Municipality', 'Paradip Municipality', 'Tirtol', 'Kujang', 'Erasama', 'Balikuda', 'Naugaon', 'Raghunathpur'] },
            { name: 'Dhenkanal', cities: ['Dhenkanal Municipality', 'Bhuban NAC', 'Kamakhyanagar NAC', 'Hindol NAC', 'Gondia', 'Odapada', 'Parjang'] },
            { name: 'Angul', cities: ['Angul Municipality', 'Talcher Municipality', 'NTPC Kaniha', 'Athmallik NAC', 'Pallahara', 'Banarpal', 'Chhendipada', 'Kishorenagar'] },
            { name: 'Nayagarh', cities: ['Nayagarh Municipality', 'Khandapada NAC', 'Odagaon NAC', 'Ranpur NAC', 'Daspalla NAC', 'Bhapur', 'Gania', 'Nuagaon'] },
            { name: 'Sundargarh', cities: ['Rourkela (RMC)', 'Sundargarh Municipality', 'Rajgangpur Municipality', 'Biramitrapur Municipality', 'Bonai', 'Koida', 'Lathikata', 'Panposh'] },
            { name: 'Sambalpur', cities: ['Sambalpur (SMC)', 'Burla', 'Hirakud', 'Kuchinda NAC', 'Redhakhol (Rairakhol) NAC', 'Rengali', 'Dhankauda', 'Maneswar'] },
            { name: 'Bargarh', cities: ['Bargarh Municipality', 'Barpali NAC', 'Padampur NAC', 'Attabira NAC', 'Bijepur NAC', 'Bhatli', 'Bheden', 'Sohela'] },
            { name: 'Jharsuguda', cities: ['Jharsuguda Municipality', 'Brajrajnagar Municipality', 'Belpahar Municipality', 'Laikera', 'Kolabira', 'Lakhanpur'] },
            { name: 'Deogarh (Debagarh)', cities: ['Deogarh Municipality', 'Barkote', 'Reamal', 'Tileibani'] },
            { name: 'Subarnapur (Sonepur)', cities: ['Sonepur Municipality', 'Tarbha NAC', 'Binka NAC', 'Dunguripali', 'Birmaharajpur', 'Ullunda'] },
            { name: 'Balangir', cities: ['Balangir Municipality', 'Titilagarh Municipality', 'Patnagarh NAC', 'Kantabanji NAC', 'Tushura NAC', 'Saintala', 'Muribahal', 'Puintala'] },
            { name: 'Nuapada', cities: ['Nuapada', 'Khariar NAC', 'Khariar Road NAC', 'Komna', 'Sinapali', 'Boden'] },
            { name: 'Kalahandi', cities: ['Bhawanipatna Municipality', 'Kesinga NAC', 'Junagarh NAC', 'Dharamgarh NAC', 'Mukhiguda', 'Jaipatna', 'Lanjigarh', 'Karlamunda'] },
            { name: 'Rayagada', cities: ['Rayagada Municipality', 'Gunupur Municipality', 'Gudari NAC', 'Bissam Cuttack', 'Muniguda', 'Chandrapur', 'Padmapur'] },
            { name: 'Koraput', cities: ['Jeypore Municipality', 'Koraput Municipality', 'Sunabeda Municipality', 'Kotpad NAC', 'Damanjodi', 'Borigumma', 'Kundura', 'Semiliguda'] },
            { name: 'Malkangiri', cities: ['Malkangiri Municipality', 'Balimela NAC', 'Kalimela', 'Mathili', 'Chitrakonda', 'Podia', 'Khairput'] },
            { name: 'Nabarangpur', cities: ['Nabarangpur Municipality', 'Umerkote Municipality', 'Khatiguda', 'Chandahandi', 'Jharigam', 'Raighar', 'Tentulikhunti'] },
            { name: 'Kandhamal', cities: ['Phulbani Municipality', 'G. Udayagiri NAC', 'Baliguda NAC', 'Daringbadi', 'Tikabali', 'Raikia', 'Chakapada'] },
            { name: 'Boudh', cities: ['Boudhgarh NAC', 'Harbhanga (Chharichhak)', 'Kantamal', 'Manamunda', 'Purunakatak'] },
            { name: 'Gajapati', cities: ['Paralakhemundi Municipality', 'Kashinagar NAC', 'Mohana', 'R. Udayagiri', 'Gumma', 'Rayagada Block', 'Gosani'] }
        ]
    },
    {
        name: 'Punjab',
        type: 'State',
        districts: [
            { name: 'Ludhiana', cities: ['Ludhiana', 'Khanna', 'Jagraon', 'Samrala', 'Doraha'] },
            { name: 'Amritsar', cities: ['Amritsar', 'Attari', 'Majitha', 'Jandiala Guru'] },
            { name: 'Jalandhar', cities: ['Jalandhar', 'Phagwara', 'Nakodar', 'Goraya', 'Adampur'] },
            { name: 'Patiala', cities: ['Patiala', 'Rajpura', 'Nabha', 'Samana'] },
            { name: 'Bathinda', cities: ['Bathinda', 'Mansa', 'Rampura Phul', 'Talwandi Sabo'] },
            { name: 'SAS Nagar (Mohali)', cities: ['Mohali', 'Zirakpur', 'Kharar', 'Dera Bassi', 'Kurali'] },
            { name: 'Hoshiarpur', cities: ['Hoshiarpur', 'Dasuya', 'Mukerian', 'Garhshankar'] },
            { name: 'Gurdaspur', cities: ['Gurdaspur', 'Batala', 'Pathankot'] },
            { name: 'Moga', cities: ['Moga', 'Dharamkot'] },
            { name: 'Sangrur', cities: ['Sangrur', 'Malerkotla', 'Sunam'] }
        ]
    },
    {
        name: 'Rajasthan',
        type: 'State',
        districts: [
            { name: 'Jaipur', cities: ['Jaipur', 'Bagru', 'Chomu', 'Kotputli', 'Amer', 'Sanger'] },
            { name: 'Jodhpur', cities: ['Jodhpur', 'Phalodi', 'Piparcity'] },
            { name: 'Udaipur', cities: ['Udaipur', 'Fatehnagar', 'Salumbar'] },
            { name: 'Kota', cities: ['Kota', 'Ramganj Mandi'] },
            { name: 'Ajmer', cities: ['Ajmer', 'Beawar', 'Kishangarh', 'Pushkar'] },
            { name: 'Alwar', cities: ['Alwar', 'Bhiwadi', 'Behror', 'Neemrana', 'Tijara'] },
            { name: 'Bikaner', cities: ['Bikaner', 'Nokha', 'Deshnoke'] },
            { name: 'Bhilwara', cities: ['Bhilwara', 'Shahpura', 'Gulabpura'] },
            { name: 'Sikar', cities: ['Sikar', 'Fatehpur', 'Lakshmangarh', 'Neem Ka Thana'] },
            { name: 'Jhunjhunu', cities: ['Jhunjhunu', 'Nawalgarh', 'Pilani', 'Chirawa'] },
            { name: 'Sri Ganganagar', cities: ['Sri Ganganagar', 'Suratgarh', 'Raisinghnagar'] },
            { name: 'Bharatpur', cities: ['Bharatpur', 'Bayana', 'Deeg'] }
        ]
    },
    {
        name: 'Sikkim',
        type: 'State',
        districts: [
            { name: 'Gangtok', cities: ['Gangtok', 'Singtam', 'Ranipool'] },
            { name: 'Namchi', cities: ['Namchi', 'Jorethang', 'Ravangla'] },
            { name: 'Gyalshing', cities: ['Pelling', 'Gyalshing'] },
            { name: 'Mangan', cities: ['Mangan', 'Chungthang'] }
        ]
    },
    {
        name: 'Tamil Nadu',
        type: 'State',
        districts: [
            { name: 'Chennai', cities: ['Chennai', 'Tambaram', 'Avadi', 'Velachery', 'Anna Nagar', 'Adyar', 'T. Nagar', 'Porur', 'Guindy'] },
            { name: 'Coimbatore', cities: ['Coimbatore', 'Pollachi', 'Mettupalayam', 'Sulur'] },
            { name: 'Madurai', cities: ['Madurai', 'Melur', 'Tirumangalam', 'Vadipatti'] },
            { name: 'Tiruchirappalli (Trichy)', cities: ['Tiruchirappalli', 'Manapparai', 'Srirangam', 'Thuvakudi'] },
            { name: 'Salem', cities: ['Salem', 'Attur', 'Mettur', 'Omalur'] },
            { name: 'Tiruppur', cities: ['Tiruppur', 'Avinashi', 'Dharapuram', 'Palladam'] },
            { name: 'Chengalpattu', cities: ['Chengalpattu', 'Kanchipuram', 'Maraimalai Nagar', 'Mahabalipuram'] },
            { name: 'Erode', cities: ['Erode', 'Bhavani', 'Gobichettipalayam', 'Perundurai'] },
            { name: 'Vellore', cities: ['Vellore', 'Katpadi', 'Gudiyatham', 'Ranipet', 'Tirupathur'] },
            { name: 'Kanyakumari', cities: ['Nagercoil', 'Kanyakumari', 'Padmanabhapuram', 'Marthandam'] },
            { name: 'Thanjavur', cities: ['Thanjavur', 'Kumbakonam', 'Pattukkottai'] },
            { name: 'Thoothukudi (Tuticorin)', cities: ['Thoothukudi', 'Tiruchendur', 'Kovilpatti'] }
        ]
    },
    {
        name: 'Telangana',
        type: 'State',
        districts: [
            { name: 'Hyderabad & Ranga Reddy', cities: ['Hyderabad', 'Secunderabad', 'Cyberabad', 'Gachibowli', 'Kukatpally', 'Shamshabad', 'Madhapur', 'Hitech City', 'LB Nagar', 'LB Nagar'] },
            { name: 'Medchal-Malkajgiri', cities: ['Malkajgiri', 'Uppal', 'Kompally', 'Alwal', 'Medchal', 'Quthbullapur'] },
            { name: 'Hanamkonda (Warangal)', cities: ['Warangal', 'Hanamkonda', 'Kazipet'] },
            { name: 'Nizamabad', cities: ['Nizamabad', 'Armoor', 'Bodhan'] },
            { name: 'Karimnagar', cities: ['Karimnagar', 'Huzurabad', 'Ramagundam'] },
            { name: 'Khammam', cities: ['Khammam', 'Sathupally', 'Kothagudem', 'Palwancha'] },
            { name: 'Nalgonda', cities: ['Nalgonda', 'Miryalaguda', 'Suryapet'] },
            { name: 'Sangareddy', cities: ['Sangareddy', 'Patancheru', 'Zaheerabad'] },
            { name: 'Mahbubnagar', cities: ['Mahbubnagar', 'Jadcherla'] }
        ]
    },
    {
        name: 'Tripura',
        type: 'State',
        districts: [
            { name: 'West Tripura', cities: ['Agartala', 'Jirania', 'Ranirbazar'] },
            { name: 'Gomati', cities: ['Udaipur', 'Amarpur'] },
            { name: 'North Tripura', cities: ['Dharmanagar', 'Kailashahar'] },
            { name: 'South Tripura', cities: ['Belonia', 'Sabroom'] }
        ]
    },
    {
        name: 'Uttar Pradesh',
        type: 'State',
        districts: [
            { name: 'Lucknow', cities: ['Lucknow', 'Gomti Nagar', 'Chinhat', 'Malihabad', 'Alambagh', 'Hazratganj', 'Indira Nagar'] },
            { name: 'Gautam Buddha Nagar (Noida)', cities: ['Noida', 'Greater Noida', 'Jewar', 'Dadri', 'Noida Extension (Greater Noida West)'] },
            { name: 'Ghaziabad', cities: ['Ghaziabad', 'Indirapuram', 'Loni', 'Modinagar', 'Crossings Republik', 'Vasundhara', 'Vaishali'] },
            { name: 'Kanpur Nagar', cities: ['Kanpur', 'Bithoor', 'Kalyanpur', 'Kidwai Nagar'] },
            { name: 'Varanasi', cities: ['Varanasi', 'Sarnath', 'Pindra', 'Shivpur'] },
            { name: 'Agra', cities: ['Agra', 'Fatehpur Sikri', 'Etmadpur'] },
            { name: 'Meerut', cities: ['Meerut', 'Sardhana', 'Mawana'] },
            { name: 'Prayagraj (Allahabad)', cities: ['Prayagraj', 'Phulpur', 'Naini'] },
            { name: 'Gorakhpur', cities: ['Gorakhpur', 'Sahjanwa', 'Bansgaon'] },
            { name: 'Bareilly', cities: ['Bareilly', 'Nawabganj', 'Aonla'] },
            { name: 'Aligarh', cities: ['Aligarh', 'Khair', 'Atrrauli'] },
            { name: 'Moradabad', cities: ['Moradabad', 'Chandausi', 'Thakurdwara'] },
            { name: 'Saharanpur', cities: ['Saharanpur', 'Deoband', 'Nakur'] },
            { name: 'Mathura', cities: ['Mathura', 'Vrindavan', 'Govardhan', 'Kosi Kalan'] },
            { name: 'Ayodhya (Faizabad)', cities: ['Ayodhya', 'Faizabad', 'Rudauli'] },
            { name: 'Jhansi', cities: ['Jhansi', 'Mauranipur', 'Babina'] }
        ]
    },
    {
        name: 'Uttarakhand',
        type: 'State',
        districts: [
            { name: 'Dehradun', cities: ['Dehradun', 'Mussoorie', 'Rishikesh', 'Vikasnagar', 'Clement Town', 'Doiwala'] },
            { name: 'Haridwar', cities: ['Haridwar', 'Roorkee', 'Laksar', 'Manglaur'] },
            { name: 'Nainital', cities: ['Nainital', 'Haldwani', 'Ramnagar', 'Bhowali'] },
            { name: 'Udham Singh Nagar', cities: ['Rudrapur', 'Kashipur', 'Pantnagar', 'Kichha', 'Sitarganj'] },
            { name: 'Almora', cities: ['Almora', 'Ranikhet'] },
            { name: 'Pauri Garhwal', cities: ['Kotdwar', 'Pauri', 'Srinagar'] }
        ]
    },
    {
        name: 'West Bengal',
        type: 'State',
        districts: [
            { name: 'Kolkata', cities: ['Kolkata', 'Salt Lake (Bidhannagar)', 'New Town', 'Alipore', 'Ballygunge', 'Jadavpur', 'Park Street'] },
            { name: 'North 24 Parganas', cities: ['Barasat', 'Barrackpore', 'Bangar', 'Rajarhat', 'Habra', 'Basirhat', 'Kanchrapara'] },
            { name: 'South 24 Parganas', cities: ['Sonarpur', 'Baruipur', 'Diamond Harbour', 'Budge Budge', 'Canning'] },
            { name: 'Howrah', cities: ['Howrah', 'Bally', 'Uluberia', 'Bagnan'] },
            { name: 'Paschim Bardhaman', cities: ['Durgapur', 'Asansol', 'Raniganj', 'Kulti'] },
            { name: 'Purba Bardhaman', cities: ['Bardhaman', 'Kalna', 'Katwa'] },
            { name: 'Darjeeling & Kalimpong', cities: ['Siliguri', 'Darjeeling', 'Kurseong', 'Kalimpong'] },
            { name: 'Hooghly', cities: ['Chinsurah', 'Chandannagar', 'Serampore', 'Rishra', 'Bandel'] },
            { name: 'Nadia', cities: ['Krishnanagar', 'Kalyani', 'Ranaghat', 'Nabadwip'] },
            { name: 'Murshidabad', cities: ['Baharampur', 'Murshidabad', 'Jangipur'] }
        ]
    },

    // ── UNION TERRITORIES OF INDIA ──
    {
        name: 'Delhi',
        type: 'Union Territory',
        districts: [
            { name: 'New Delhi', cities: ['New Delhi', 'Connaught Place', 'Chanakyapuri', 'Barakhamba'] },
            { name: 'South Delhi', cities: ['Saket', 'Hauz Khas', 'Vasant Kunj', 'Greater Kailash', 'Green Park', 'Malviya Nagar', 'Mehrauli'] },
            { name: 'North Delhi', cities: ['Civil Lines', 'Pitampura', 'Rohini', 'Model Town', 'Kamla Nagar'] },
            { name: 'East Delhi', cities: ['Laxmi Nagar', 'Preet Vihar', 'Mayur Vihar', 'Nirman Vihar', 'IP Extension'] },
            { name: 'West Delhi', cities: ['Janakpuri', 'Rajouri Garden', 'Dwarka', 'Paschim Vihar', 'Tilak Nagar', 'Punjabi Bagh'] },
            { name: 'Shahdara & North East Delhi', cities: ['Shahdara', 'Dilshad Garden', 'Seelampur', 'Yamuna Vihar'] },
            { name: 'South West Delhi', cities: ['Dwarka Sub City', 'Vasant Vihar', 'Najafgarh'] }
        ]
    },
    {
        name: 'Andaman & Nicobar Islands',
        type: 'Union Territory',
        districts: [
            { name: 'South Andaman', cities: ['Port Blair', 'Garacharma', 'Bambooflat'] },
            { name: 'North & Middle Andaman', cities: ['Mayabunder', 'Diglipur', 'Rangat'] },
            { name: 'Nicobar', cities: ['Car Nicobar', 'Kamorta'] }
        ]
    },
    {
        name: 'Chandigarh',
        type: 'Union Territory',
        districts: [
            { name: 'Chandigarh', cities: ['Chandigarh', 'Manimajra', 'Sector 17', 'Sector 35', 'Sector 43', 'Industrial Area'] }
        ]
    },
    {
        name: 'Dadra and Nagar Haveli and Daman and Diu',
        type: 'Union Territory',
        districts: [
            { name: 'Daman', cities: ['Daman', 'Nani Daman', 'Moti Daman'] },
            { name: 'Diu', cities: ['Diu', 'Ghoghla'] },
            { name: 'Dadra & Nagar Haveli', cities: ['Silvassa', 'Amli', 'Khanvel'] }
        ]
    },
    {
        name: 'Jammu and Kashmir',
        type: 'Union Territory',
        districts: [
            { name: 'Srinagar', cities: ['Srinagar', 'Ganderbal', 'Lal Chowk', 'Hazratbal'] },
            { name: 'Jammu', cities: ['Jammu', 'R S Pura', 'Akhnoor', 'Nagrota'] },
            { name: 'Anantnag', cities: ['Anantnag', 'Pahalgam', 'Bijbehara'] },
            { name: 'Baramulla', cities: ['Baramulla', 'Gulmarg', 'Sopore', 'Uri'] },
            { name: 'Udhampur', cities: ['Udhampur', 'Chenani', 'Ramnagar'] },
            { name: 'Kathua', cities: ['Kathua', 'Hiranagar'] }
        ]
    },
    {
        name: 'Ladakh',
        type: 'Union Territory',
        districts: [
            { name: 'Leh', cities: ['Leh', 'Diskit (Nubra Valley)', 'Nyoma', 'Choglamsar'] },
            { name: 'Kargil', cities: ['Kargil', 'Drass', 'Zanskar', 'Sankoo'] }
        ]
    },
    {
        name: 'Lakshadweep',
        type: 'Union Territory',
        districts: [
            { name: 'Lakshadweep', cities: ['Kavaratti', 'Agatti', 'Amini', 'Andrott', 'Minicoy'] }
        ]
    },
    {
        name: 'Puducherry',
        type: 'Union Territory',
        districts: [
            { name: 'Puducherry', cities: ['Puducherry', 'Oulgaret', 'Auroville', 'Villianur'] },
            { name: 'Karaikal', cities: ['Karaikal', 'TR Pattinam'] },
            { name: 'Mahe', cities: ['Mahe'] },
            { name: 'Yanam', cities: ['Yanam'] }
        ]
    }
]

// Inject backward-compatible flattened `.cities` array into state objects dynamically
indianStates.forEach(state => {
    const flattenedCities: string[] = []
    state.districts.forEach(d => {
        d.cities.forEach(c => {
            if (!flattenedCities.includes(c)) flattenedCities.push(c)
        })
    })
    state.cities = flattenedCities
})

// Helper getters
export function getAllStateNames(): string[] {
    return indianStates.map(s => s.name)
}

export function getDistrictsForState(stateName: string): DistrictData[] {
    const state = indianStates.find(s => s.name.toLowerCase() === stateName.toLowerCase())
    return state ? state.districts : []
}

export function getCitiesForDistrict(stateName: string, districtName: string): string[] {
    const districts = getDistrictsForState(stateName)
    const dist = districts.find(d => d.name.toLowerCase() === districtName.toLowerCase())
    return dist ? dist.cities : []
}

// ── Geocoding Latitude & Longitude Coordinate Mapping for 3D Globe Hotspots ──
export const LOCATION_COORDINATES: Record<string, { lat: number; lng: number }> = {
    'Mumbai, MH': { lat: 19.076, lng: 72.8777 },
    'Mumbai': { lat: 19.076, lng: 72.8777 },
    'New Delhi, DL': { lat: 28.6139, lng: 77.209 },
    'New Delhi': { lat: 28.6139, lng: 77.209 },
    'Delhi': { lat: 28.6139, lng: 77.209 },
    'Noida': { lat: 28.5355, lng: 77.391 },
    'Greater Noida': { lat: 28.4744, lng: 77.504 },
    'Gurugram': { lat: 28.4595, lng: 77.0266 },
    'Faridabad': { lat: 28.4089, lng: 77.3178 },
    'Ghaziabad': { lat: 28.6692, lng: 77.4538 },
    'Bengaluru, KA': { lat: 12.9716, lng: 77.5946 },
    'Bengaluru': { lat: 12.9716, lng: 77.5946 },
    'Bangalore': { lat: 12.9716, lng: 77.5946 },
    'Chennai, TN': { lat: 13.0827, lng: 80.2707 },
    'Chennai': { lat: 13.0827, lng: 80.2707 },
    'Kolkata, WB': { lat: 22.5726, lng: 88.3639 },
    'Kolkata': { lat: 22.5726, lng: 88.3639 },
    'Hyderabad, TS': { lat: 17.385, lng: 78.4867 },
    'Hyderabad': { lat: 17.385, lng: 78.4867 },
    'Pune, MH': { lat: 18.5204, lng: 73.8567 },
    'Pune': { lat: 18.5204, lng: 73.8567 },
    'Ahmedabad, GJ': { lat: 23.0225, lng: 72.5714 },
    'Ahmedabad': { lat: 23.0225, lng: 72.5714 },
    'Jaipur, RJ': { lat: 26.9124, lng: 75.7873 },
    'Jaipur': { lat: 26.9124, lng: 75.7873 },
    'Surat': { lat: 21.1702, lng: 72.8311 },
    'Vadodara': { lat: 22.3072, lng: 73.1812 },
    'Rajkot': { lat: 22.3039, lng: 70.8022 },
    'Lucknow': { lat: 26.8467, lng: 80.9462 },
    'Kanpur': { lat: 26.4499, lng: 80.3319 },
    'Varanasi': { lat: 25.3176, lng: 82.9739 },
    'Agra': { lat: 27.1767, lng: 78.0081 },
    'Prayagraj': { lat: 25.4358, lng: 81.8463 },
    'Chandigarh': { lat: 30.7333, lng: 76.7794 },
    'Ludhiana': { lat: 30.901, lng: 75.8573 },
    'Amritsar': { lat: 31.634, lng: 74.8723 },
    'Jalandhar': { lat: 31.326, lng: 75.5762 },
    'Kochi': { lat: 9.9312, lng: 76.2673 },
    'Thiruvananthapuram': { lat: 8.5241, lng: 76.9366 },
    'Kozhikode': { lat: 11.2588, lng: 75.7804 },
    'Thrissur': { lat: 10.5276, lng: 76.2144 },
    'Coimbatore': { lat: 11.0168, lng: 76.9558 },
    'Madurai': { lat: 9.9252, lng: 78.1198 },
    'Salem': { lat: 11.6643, lng: 78.146 },
    'Tiruchirappalli': { lat: 10.7905, lng: 78.7047 },
    'Visakhapatnam': { lat: 17.6868, lng: 83.2185 },
    'Vijayawada': { lat: 16.5062, lng: 80.648 },
    'Bhubaneswar': { lat: 20.2961, lng: 85.8245 },
    'Cuttack': { lat: 20.4625, lng: 85.8828 },
    'Guwahati': { lat: 26.1445, lng: 91.7362 },
    'Patna': { lat: 25.5941, lng: 85.1376 },
    'Indore': { lat: 22.7196, lng: 75.8577 },
    'Bhopal': { lat: 23.2599, lng: 77.4126 },
    'Gwalior': { lat: 26.2183, lng: 78.1828 },
    'Jabalpur': { lat: 23.1815, lng: 79.9864 },
    'Ranchi': { lat: 23.3441, lng: 85.3096 },
    'Jamshedpur': { lat: 22.8046, lng: 86.2029 },
    'Dhanbad': { lat: 23.7957, lng: 86.4304 },
    'Shimla': { lat: 31.1048, lng: 77.1734 },
    'Dharamshala': { lat: 32.219, lng: 76.3234 },
    'Srinagar': { lat: 34.0837, lng: 74.7973 },
    'Jammu': { lat: 32.7266, lng: 74.857 },
    'Dehradun': { lat: 30.3165, lng: 78.0322 },
    'Haridwar': { lat: 29.9457, lng: 78.1642 },
    'Agartala': { lat: 23.8315, lng: 91.2868 },
    'Port Blair': { lat: 11.6234, lng: 92.7265 },
    'Imphal': { lat: 24.817, lng: 93.9368 },
    'Shillong': { lat: 25.5788, lng: 91.8933 },
    'Aizawl': { lat: 23.7271, lng: 92.7176 },
    'Kohima': { lat: 25.6751, lng: 94.1086 },
    'Gangtok': { lat: 27.3389, lng: 88.6065 },
    'Localhost': { lat: 20.5937, lng: 78.9629 },
    'India': { lat: 20.5937, lng: 78.9629 }
}

// Resolver for geocoding any location string into lat & lng
export function resolveLocationCoordinates(locString: string | null | undefined): { lat: number; lng: number } {
    if (!locString) return { lat: 20.5937, lng: 78.9629 }
    
    if (LOCATION_COORDINATES[locString]) return LOCATION_COORDINATES[locString]

    const parts = locString.split(',').map(p => p.trim())
    for (const part of parts) {
        if (LOCATION_COORDINATES[part]) return LOCATION_COORDINATES[part]
    }

    const hash = locString.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
    const latOffset = ((hash % 17) - 8) * 0.75
    const lngOffset = (((hash * 7) % 23) - 11) * 0.75
    return {
        lat: 20.5937 + latOffset,
        lng: 78.9629 + lngOffset
    }
}

// ── Popular Neighbourhoods & Localities for 60+ Major & Regional Indian Cities ──
export const CITY_POPULAR_LOCALITIES: Record<string, string[]> = {
    bhubaneswar: [
        'Patia', 'Chandrasekharpur', 'Baramunda', 'Nayapalli', 'Saheed Nagar',
        'Khandagiri', 'Jayadev Vihar', 'Rasulgarh', 'Jharpada', 'Laxmisagar',
        'Old Town', 'Kalinga Vihar', 'Infocity', 'Pokhariput', 'Sundarpada', 'Hanspal',
    ],
    cuttack: [
        'CDA Sector 6', 'CDA Sector 9', 'Badambadi', 'College Square', 'Mahanadi Vihar',
        'Ranihat', 'Buxi Bazar', 'Chauliaganj', 'Jagatpur', 'Link Road', 'Tulsipur',
    ],
    puri: ['Grand Road (Bada Danda)', 'Chakra Tirtha Road', 'Swargadwar', 'Talabania', 'Baliapanda', 'Siddhamahavir'],
    rourkela: ['Civil Township', 'Chhend Colony', 'Koel Nagar', 'Udit Nagar', 'Basanti Colony', 'Sector 19', 'Panposh'],
    sambalpur: ['Ainthapali', 'Budharaja', 'Burla', 'Dhanupali', 'Modipara', 'Bareipali', 'Khetrajpur'],
    berhampur: ['Gajapati Nagar', 'Bhabha Nagar', 'Gandhi Nagar', 'Aska Road', 'Ambapua', 'Lanjipalli'],
    balasore: ['Fakir Mohan Golai', 'OT Road', 'Sahadevkhunta', 'Remuna', 'Motiganj', 'Angargadia'],
    mumbai: [
        'Andheri West', 'Andheri East', 'Bandra West', 'Borivali West', 'Powai',
        'Goregaon East', 'Malad West', 'Kandivali', 'Dadar', 'Chembur',
        'Mulund West', 'Ghatkopar', 'Lower Parel', 'Worli', 'Kurla', 'Mira Road',
    ],
    'navi mumbai': ['Vashi', 'Kharghar', 'Nerul', 'Panvel', 'Airoli', 'Seawoods', 'Belapur CBD', 'Kopar Khairane', 'Kamothe'],
    thane: ['Ghodbunder Road', 'Majiwada', 'Thane West', 'Kalyan West', 'Dombivli East', 'Hiranandani Estate', 'Vartak Nagar'],
    pune: [
        'Kothrud', 'Wakad', 'Hinjewadi', 'Viman Nagar', 'Kharadi', 'Baner',
        'Hadapsar', 'Pimpri-Chinchwad', 'Aundh', 'Magarpatta', 'Kondhwa', 'Sinhagad Road',
    ],
    nagpur: ['Dharampeth', 'Sadar', 'Manish Nagar', 'Sitabuldi', 'Trimurti Nagar', 'Wardha Road', 'Pratap Nagar'],
    nashik: ['College Road', 'Indira Nagar', 'Gangapur Road', 'Panchavati', 'Cidco', 'Satpur'],
    'new delhi': [
        'Dwarka', 'Rohini', 'Saket', 'Lajpat Nagar', 'Janakpuri', 'Vasant Kunj',
        'Laxmi Nagar', 'Karol Bagh', 'Pitampura', 'Mayur Vihar', 'Okhla', 'Connaught Place', 'Uttam Nagar',
    ],
    delhi: [
        'Dwarka', 'Rohini', 'Saket', 'Lajpat Nagar', 'Janakpuri', 'Vasant Kunj',
        'Laxmi Nagar', 'Karol Bagh', 'Pitampura', 'Mayur Vihar', 'Uttam Nagar', 'Paschim Vihar',
    ],
    noida: [
        'Sector 62', 'Sector 18', 'Sector 137', 'Sector 75', 'Sector 76',
        'Noida Extension (Greater Noida West)', 'Sector 15', 'Sector 50', 'Sector 128', 'Sector 45',
    ],
    'greater noida': ['Pari Chowk', 'Alpha 1', 'Beta 2', 'Knowledge Park', 'Gaur City', 'Techzone 4', 'Omega 1'],
    gurugram: [
        'DLF Phase 3', 'Sector 56', 'Sohna Road', 'Golf Course Extension', 'Sector 49',
        'Palam Vihar', 'Sushant Lok', 'MG Road', 'Sector 82', 'Udyog Vihar',
    ],
    ghaziabad: ['Indirapuram', 'Vaishali', 'Raj Nagar Extension', 'Vasundhara', 'Crossings Republik', 'Kaushambi'],
    faridabad: ['Sector 15', 'NIT Faridabad', 'Greater Faridabad (Neharpar)', 'Sector 21C', 'Greenfield Colony'],
    bengaluru: [
        'Whitefield', 'Indiranagar', 'Koramangala', 'HSR Layout', 'Electronic City',
        'Marathahalli', 'BTM Layout', 'JP Nagar', 'Yelahanka', 'Hebbal',
        'Jayanagar', 'Sarjapur Road', 'Bellandur', 'Rajajinagar', 'Malleswaram',
    ],
    mysuru: ['Vijayanagar', 'Kuvempunagar', 'Saraswathipuram', 'Gokulam', 'Hebbal', 'Jayalakshmipuram'],
    mangaluru: ['Bejai', 'Kadri', 'Surathkal', 'Kankanady', 'Hampankatta', 'Urwa'],
    hyderabad: [
        'Gachibowli', 'Madhapur', 'Kukatpally', 'Kondapur', 'Banjara Hills',
        'Miyapur', 'Begumpet', 'Secunderabad', 'LB Nagar', 'Dilsukhnagar',
        'Manikonda', 'Ameerpet', 'Uppal', 'Jubilee Hills',
    ],
    warangal: ['Hanamkonda', 'Kazipet', 'Subedari', 'Naimnagar', 'Kashibugga'],
    visakhapatnam: ['MVP Colony', 'Madhurawada', 'Gajuwaka', 'Dwaraka Nagar', 'Seethammadhara', 'Rushikonda', 'NAD Junction'],
    vijayawada: ['Benz Circle', 'Gollapudi', 'Patamata', 'Governorpet', 'Poranki', 'Bhavanipuram'],
    chennai: [
        'Velachery', 'Anna Nagar', 'OMR (Thoraipakkam)', 'Adyar', 'T. Nagar',
        'Tambaram', 'Porur', 'Chromepet', 'Medavakkam', 'Nungambakkam', 'Guindy', 'Ambattur',
    ],
    coimbatore: ['RS Puram', 'Gandhipuram', 'Peelamedu', 'Saravanampatti', 'Saibaba Colony', 'Singanallur'],
    madurai: ['Anna Nagar', 'KK Nagar', 'SS Colony', 'viswanathapuram', 'Mattuthavani', 'Thirunagar'],
    kolkata: [
        'Salt Lake (Bidhannagar)', 'New Town (Rajarhat)', 'Ballygunge', 'Garia', 'Behala',
        'Dum Dum', 'Tollygunge', 'Jadavpur', 'Park Street', 'Kasba', 'Barasat',
    ],
    howrah: ['Shibpur', 'Liluah', 'Bally', 'Santragachi', 'Salkia', 'Kadamtala'],
    siliguri: ['Sevoke Road', 'Pradhan Nagar', 'Matigara', 'Hakimpara', 'Ashram Para'],
    ahmedabad: [
        'SG Highway', 'Bopal', 'Satellite', 'Prahlad Nagar', 'Navrangpura',
        'Vastrapur', 'Gota', 'Maninagar', 'Chandkheda', 'Nikol', 'Thaltej',
    ],
    surat: ['Vesu', 'Adajan', 'Varachha', 'Pal', 'Katargam', 'Piplod', 'City Light', 'Udhna'],
    vadodara: ['Alkapuri', 'Gotri', 'Manjalpur', 'Waghodia Road', 'Vasna-Bhayli', 'Karelibaug'],
    rajkot: ['Kalawad Road', 'University Road', '150 Feet Ring Road', 'Raiya Road', 'Mavdi'],
    jaipur: [
        'Vaishali Nagar', 'Mansarovar', 'Malviya Nagar', 'Jagatpura', 'C-Scheme',
        'Raja Park', 'Tonk Road', 'Jhotwara', 'Vidhyadhar Nagar', 'Pratap Nagar',
    ],
    udaipur: ['Hiran Magri', 'Fatehpura', 'Sukhadia Circle', 'Bhuwana', 'Pratap Nagar'],
    jodhpur: ['Sardarpura', 'Ratanada', 'Shastri Nagar', 'Paota', 'Chopasni Housing Board'],
    kota: ['Talwandi', 'Mahaveer Nagar', 'Vigyan Nagar', 'Kunhari (Landmark City)', 'Dadabari'],
    lucknow: [
        'Gomti Nagar', 'Indira Nagar', 'Aliganj', 'Hazratganj', 'Mahanagar',
        'Jankipuram', 'Ashiyana', 'Sushant Golf City', 'Chinhat', 'Alambagh',
    ],
    kanpur: ['Swaroop Nagar', 'Kakadeo', 'Kalyanpur', 'Kidwai Nagar', 'Civil Lines', 'Govind Nagar'],
    varanasi: ['Lanka', 'Sigra', 'Mahmoorganj', 'Bhelupur', 'Shivpur', 'Sarnath', 'Pandeypur'],
    prayagraj: ['Civil Lines', 'Naini', 'Jhunsi', 'George Town', 'Katra', 'Lukarganj'],
    agra: ['Sanjay Place', 'Kamla Nagar', 'Sikandra', 'Dayal Bagh', 'Tajganj', 'Fatehabad Road'],
    meerut: ['Shastri Nagar', 'Ganga Nagar', 'Modipuram', 'Pallavpuram', 'Saket', 'Kanker Khera'],
    kochi: ['Kakkanad', 'Edappally', 'vyttila', 'Palarivattom', 'Panampilly Nagar', 'Aluva', 'Kaloor', 'Fort Kochi'],
    thiruvananthapuram: ['Kazhakkoottam', 'Pattom', 'Kowdiar', 'Vazhuthacaud', 'Sreekaryam', 'Ulloor'],
    indore: ['Vijay Nagar', 'Palasia', 'Bhawarkua', 'Super Corridor', 'Rau', 'Rajendra Nagar', 'Nipania', 'Sudama Nagar'],
    bhopal: ['MP Nagar', 'Arera Colony', 'Kolar Road', 'Hoshangabad Road', 'Bairagarh', 'Ayodhya Bypass', 'Indrapuri'],
    chandigarh: ['Sector 17', 'Sector 22', 'Sector 34', 'Sector 35', 'Sector 43', 'Manimajra', 'Industrial Area Phase 1'],
    mohali: ['Phase 7', 'Sector 70', 'Kharar', 'Zirakpur', 'Aerocity', 'Phase 3B2'],
    ludhiana: ['Model Town', 'Sarabha Nagar', 'Dugri', 'Civil Lines', 'Ferozepur Road', 'BRS Nagar', 'Haibowal'],
    amritsar: ['Ranjit Avenue', 'Lawrence Road', 'Mall Road', 'GT Road', 'Chheharta', 'Majitha Road'],
    patna: ['Boring Road', 'Kankarbagh', 'Bailey Road', 'Rajendra Nagar', 'Danapur', 'Patliputra Colony', 'Fraser Road'],
    ranchi: ['Lalpur', 'Morabadi', 'Doranda', 'Kanke Road', 'Harmu', 'Hinoo', 'Bariatu'],
    jamshedpur: ['Bistupur', 'Sakchi', 'Mango', 'Kadma', 'Sonari', 'Telco Colony', 'Adityapur'],
    dhanbad: ['Bank More', 'Hirapur', 'Saraidhela', 'Bartand', 'Govindpur'],
    raipur: ['Shankar Nagar', 'Telibandha', 'Pandri', 'Naya Raipur', 'Tatibandh', 'Devendra Nagar'],
    guwahati: ['GS Road', 'Beltola', 'Six Mile', 'Zoo Road', 'Ganeshguri', 'Pan Bazar', 'Jalukbari'],
    dehradun: ['Rajpur Road', 'Sahastradhara Road', 'Clement Town', 'Vasant Vihar', 'GMS Road', 'Prem Nagar'],
    panaji: ['Miramar', 'Dona Paula', 'Porvorim', 'Mapusa', 'Margao', 'Calangute'],
    srinagar: ['Lal Chowk', 'Rajbagh', 'Hyderpora', 'Bemina', 'Jawahar Nagar'],
    jammu: ['Gandhi Nagar', 'Trikuta Nagar', 'Channi Himmat', 'Talab Tillo', 'Janipur'],
}

/**
 * Returns popular neighbourhoods / localities for a selected Indian city (handles aliases like Bangalore -> Bengaluru, Gurgaon -> Gurugram, RMC/SMC suffixes).
 */
export function getPopularLocalitiesForCity(rawCity?: string | null): string[] {
    if (!rawCity) return []
    let key = rawCity
        .trim()
        .toLowerCase()
        .replace(/\s*\([^)]*\)/g, '')
        .replace(/\s+(municipality|municipal\s+corporation|nac|town)$/i, '')
        .trim()

    if (key === 'bangalore') key = 'bengaluru'
    if (key === 'gurgaon') key = 'gurugram'
    if (key === 'allahabad') key = 'prayagraj'
    if (key === 'vizag') key = 'visakhapatnam'
    if (key === 'cochin') key = 'kochi'
    if (key === 'trivandrum') key = 'thiruvananthapuram'
    if (key === 'trichy') key = 'tiruchirappalli'
    if (key === 'calcutta') key = 'kolkata'
    if (key === 'bombay') key = 'mumbai'
    if (key === 'madras') key = 'chennai'

    return CITY_POPULAR_LOCALITIES[key] || []
}
