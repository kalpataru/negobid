import { indianStates } from './india-data';
import { CATEGORIES } from './categories-data';

export { CATEGORIES };

export const INDEXNOW_KEY = '764c679a835b448f8a15993dfde32ba3';
export const PUBLIC_PRODUCTION_HOST = 'negobid.com';
export const PUBLIC_PRODUCTION_URL = 'https://negobid.com';

function resolveCleanBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_BASE_URL || '').trim();
  if (!raw) {
    return process.env.NODE_ENV === 'development' ? 'http://localhost:3002' : PUBLIC_PRODUCTION_URL;
  }
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const stripped = withProtocol.replace(/\/+$/, '');
  if (process.env.NODE_ENV === 'production' && /localhost|127\.0\.0\.1/i.test(stripped)) {
    return PUBLIC_PRODUCTION_URL;
  }
  return stripped;
}

export const BASE_URL = resolveCleanBaseUrl();

/**
 * Ensures any path or URL used in JSON-LD structured data (e.g. BreadcrumbList `item` / `@id`)
 * is a strictly valid RFC-3986 absolute URL with scheme and host.
 */
export function toAbsoluteSeoUrl(urlOrPath?: string | null, fallbackBase: string = BASE_URL): string | undefined {
  const raw = (urlOrPath || '').trim();
  if (!raw || raw === '#') return undefined;

  const cleanBase = (fallbackBase || PUBLIC_PRODUCTION_URL).replace(/\/+$/, '');
  let candidate: string;

  if (/^https?:\/\//i.test(raw)) {
    candidate = raw;
  } else if (raw.startsWith('/')) {
    candidate = `${cleanBase}${raw}`;
  } else {
    candidate = `${cleanBase}/${raw}`;
  }

  try {
    const parsed = new URL(candidate);
    parsed.pathname = parsed.pathname.replace(/\/{2,}/g, '/');
    return parsed.toString();
  } catch {
    try {
      const parsed = new URL(encodeURI(candidate));
      parsed.pathname = parsed.pathname.replace(/\/{2,}/g, '/');
      return parsed.toString();
    } catch {
      return undefined;
    }
  }
}

// Comprehensive branded, national, city-level, and category-intent keywords
export const CORE_SEO_KEYWORDS: string[] = [
  'negobid',
  'nego bid',
  'negobid.com',
  'b2b marketplace india',
  'post buyer requirement',
  'rfq marketplace india',
  'reverse auction b2b',
  'sellers bid on requirements',
  'list your business online',
  'verified suppliers india',
  'wholesale manufacturers india',
  'b2b negotiation platform',
  'indiamart alternative',
  'tradeindia alternative',
  'packaging suppliers india',
  'custom manufacturing quotes',
  'bulk order bidding',
  'global sourcing india',
  'gst verified sellers',
  'ads',
  'indi ads',
  'india ads',
  'online ads',
  'local ads',
  'classifieds',
  'free classifieds',
  'free classifieds india',
  'classified ads india',
  'buy and sell india',
  'local classifieds',
  'mumbai ads',
  'bangalore ads',
  'delhi ads',
  'hyderabad ads',
  'chennai ads',
  'pune ads',
  'kolkata ads',
  'ahmedabad ads',
  'jaipur ads',
  'surat ads',
  'lucknow ads',
  'chandigarh ads',
  'kochi ads',
  'indore ads',
  'bhubaneswar ads',
  'noida ads',
  'gurgaon ads',
  'houses for sale',
  'property ads india',
  'post property ad free',
  'rent house without broker',
  'plots for sale',
  'pg and room rent',
  'used cars india',
  'used bikes and scooters',
  'sell my car free',
  'sell my bike online',
  'second hand mobiles',
  'used laptops india',
  'mobiles and electronics',
  'home and office furniture',
  'find a job',
  'post vacancy',
  'post job free',
  'work from home jobs',
  'part time jobs india',
  'local jobs near me',
  'local services india',
  'home repair services',
  'tuition and coaching ads',
  'classifieds website india',
  'sell online free india',
  'second hand bikes india',
  'used smartphones india',
  '2bhk flat for rent india',
  'sell old items online',
  'sell used items fast',
  'second hand marketplace',
  'direct buyer seller india',
  'olx alternative india',
  'quikr alternative',
  'find house rent',
  'buy house',
  'rent a restaurant',
  'commercial property for rent',
  'buy used car in bangalore',
  'house for rent in mumbai',
];

// Helper to slugify a text
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');
}

/**
 * Returns a canonical URL-safe seller handle that is guaranteed to resolve in `/seller/[id]`
 * without triggering 308 redirect loops or 404s when usernames contain `@`, `.`, or spaces.
 */
export function getCanonicalSellerHandle(user: { id: string; username?: string | null }): string {
  const raw = (user.username || '').trim();
  if (raw.length >= 3 && /^[a-zA-Z0-9_-]+$/.test(raw)) {
    return raw.toLowerCase();
  }
  return user.id;
}

const LEGACY_CATEGORY_SLUG_ALIASES: Record<string, string> = {
  'commercial-b2b': 'Business',
  'books-sports-hobbies': 'Sports & Fitness',
  'cars': 'Vehicles',
  'cars-vehicles': 'Vehicles',
  'property': 'Real Estate',
  'properties': 'Real Estate',
  'bikes': 'Bikes & Scooters',
};

// Map slug to display category
export function getCategoryFromSlug(slug?: string): string | undefined {
  if (!slug) return undefined;
  const lower = slug.toLowerCase().trim();
  const exact = CATEGORIES.find(cat => slugify(cat) === lower);
  if (exact) return exact;
  return LEGACY_CATEGORY_SLUG_ALIASES[lower];
}

// Map slug to display state
export function getStateFromSlug(slug?: string): string | undefined {
  if (!slug) return undefined;
  return indianStates.map(s => s.name).find(state => slugify(state) === slug.toLowerCase());
}

// Build a lookup of all known Indian cities & districts from indianStates
const ALL_KNOWN_CITIES: { city: string; state: string; slug: string }[] = (() => {
  const list: { city: string; state: string; slug: string }[] = [];
  const seen = new Set<string>();
  for (const st of indianStates) {
    const cityNames = new Set<string>([
      ...(st.cities || []),
      ...st.districts.flatMap(d => [d.name, ...(d.cities || [])]),
    ]);
    for (const c of cityNames) {
      const s = slugify(c);
      const key = `${s}__${slugify(st.name)}`;
      if (s && !seen.has(key)) {
        seen.add(key);
        list.push({ city: c, state: st.name, slug: s });
      }
    }
  }
  return list;
})();

// Map city slug to display city name (optionally scoped to a state)
export function getCityFromSlug(slug?: string, stateName?: string): string | undefined {
  if (!slug) return undefined;
  const clean = slug.toLowerCase().trim();
  if (stateName) {
    const matchInState = ALL_KNOWN_CITIES.find(
      item => item.slug === clean && item.state.toLowerCase() === stateName.toLowerCase()
    );
    if (matchInState) return matchInState.city;
  }
  const matchAny = ALL_KNOWN_CITIES.find(item => item.slug === clean);
  if (matchAny) return matchAny.city;

  // Fallback for valid alphabetic city slugs not in static list (e.g., local towns)
  if (/^[a-z0-9-]{2,45}$/.test(clean) && !['category', 'state', 'city', 'page', 'sort'].includes(clean)) {
    return clean
      .split('-')
      .filter(Boolean)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  return undefined;
}

export function getStateForCity(cityName?: string): string | undefined {
  if (!cityName) return undefined;
  const clean = slugify(cityName);
  return ALL_KNOWN_CITIES.find(item => item.slug === clean)?.state;
}

// Dynamic keyword generation helper using natural phrases
export function generateKeywords(category?: string, state?: string, customTitle?: string, city?: string): string[] {
  const base = [...CORE_SEO_KEYWORDS];

  if (category) {
    const catLower = category.toLowerCase();
    base.push(
      catLower,
      `buy and sell ${catLower} in india`,
      `${catLower} classifieds`,
      `used ${catLower} for sale`
    );
  }

  if (state) {
    const stLower = state.toLowerCase();
    base.push(
      `classifieds in ${stLower}`,
      `buy and sell in ${stLower}`,
      `local ads in ${stLower}`
    );
  }

  if (city) {
    const cityLower = city.toLowerCase();
    base.push(
      `classifieds in ${cityLower}`,
      `buy and sell in ${cityLower}`
    );
  }

  if (category && state) {
    const catLower = category.toLowerCase();
    const stLower = state.toLowerCase();
    base.push(
      `${catLower} in ${stLower}`,
      `buy ${catLower} in ${stLower}`
    );
  }

  if (customTitle) {
    const tLower = customTitle.toLowerCase();
    base.push(tLower, `buy ${tLower}`);
  }

  return Array.from(new Set(base.filter(Boolean)));
}

// Generate structured breadcrumb data compliant with Google Search Console BreadcrumbList specification.
// Guarantees every `item` field is a valid absolute URL (https://...) so Google never flags `Invalid URL in field "id"`.
export function getBreadcrumbSchema(items: { name: string; item?: string }[]) {
  const validItems = items.filter(entry => entry && typeof entry.name === 'string' && entry.name.trim().length > 0);

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: validItems.map((entry, index) => {
      const isLast = index === validItems.length - 1;
      const resolvedUrl = toAbsoluteSeoUrl(entry.item);

      const listItem: Record<string, any> = {
        '@type': 'ListItem',
        position: index + 1,
        name: entry.name.trim(),
      };

      if (resolvedUrl) {
        listItem.item = resolvedUrl;
      } else if (!isLast) {
        listItem.item = `${BASE_URL}/`;
      }

      return listItem;
    }),
  };
}

// Generate accurate Schema.org structured data based on the actual category and content of the listing.
// Never fabricates ratings, brands, or prices for non-product listings (such as Jobs, Matrimony, Services, or ₹0 listings).
export function getClassifiedAdSchema(ad: {
  title: string;
  description: string;
  price: number;
  category: string;
  subcategory?: string | null;
  brand?: string | null;
  condition?: string | null;
  status?: string | null;
  isExpired?: boolean;
  expiresAt?: Date | string | null;
  location?: string | null;
  city?: string | null;
  state?: string | null;
  imageUrl?: string | null;
  images?: string[];
  createdAt: Date;
  updatedAt: Date;
  url: string;
  sellerName?: string | null;
}): Record<string, any> | null {
  if (ad.category === 'Matrimony') {
    return null;
  }

  const SERVICE_CATEGORIES = new Set([
    'Services',
    'IT Services & Web Development',
    'Education',
    'Tutorial & Classes',
    'Event Planning & Venue Rental',
    'Events & Entertainment',
    'Travel & Tourism',
    'Food, Catering & Produce',
  ]);

  const resolveImg = (img: string) =>
    img.startsWith('http') ? img : `${PUBLIC_PRODUCTION_URL}${img.startsWith('/') ? '' : '/'}${img}`;

  const realImages = (ad.images || [])
    .filter(
      img =>
        img &&
        !img.includes('default-ad-placeholder') &&
        !img.toLowerCase().includes('placeholder.svg') &&
        !img.toLowerCase().includes('placeholder.com')
    )
    .map(resolveImg);

  const areaServed = ad.location || [ad.city, ad.state].filter(Boolean).join(', ') || 'India';
  const cleanDescription = ad.description.replace(/\s+/g, ' ').trim().slice(0, 300);

  const isAvailable = (!ad.status || ad.status === 'ACTIVE') && !ad.isExpired;
  const availabilityUrl = isAvailable
    ? 'https://schema.org/InStock'
    : ad.status === 'SOLD'
      ? 'https://schema.org/SoldOut'
      : 'https://schema.org/Discontinued';

  const validUntilDate = ad.expiresAt
    ? new Date(ad.expiresAt).toISOString().split('T')[0]
    : new Date((ad.updatedAt ? new Date(ad.updatedAt).getTime() : Date.now()) + 90 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0];

  // 0. Job listings: emit valid Google Jobs `JobPosting` structured data
  if (ad.category === 'Jobs') {
    const jobSchema: Record<string, any> = {
      '@context': 'https://schema.org',
      '@type': 'JobPosting',
      title: ad.title,
      description: cleanDescription,
      datePosted: (ad.createdAt ? new Date(ad.createdAt) : new Date()).toISOString(),
      validThrough: `${validUntilDate}T23:59:59Z`,
      employmentType: ad.subcategory?.toLowerCase().includes('part')
        ? 'PART_TIME'
        : 'FULL_TIME',
      hiringOrganization: {
        '@type': 'Organization',
        name: ad.sellerName || 'Direct Employer on NegoBid',
      },
      jobLocation: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          ...(ad.city ? { addressLocality: ad.city } : {}),
          ...(ad.state ? { addressRegion: ad.state } : {}),
          addressCountry: 'IN',
        },
      },
      url: ad.url,
    };
    if (ad.price > 0) {
      jobSchema.baseSalary = {
        '@type': 'MonetaryAmount',
        currency: 'INR',
        value: {
          '@type': 'QuantitativeValue',
          value: ad.price,
          unitText: 'MONTH',
        },
      };
    }
    return jobSchema;
  }

  // 1. Qualifying Business listings: emit LocalBusiness only when category is Business and valid city/state location exists
  if (ad.category === 'Business' && (ad.city || ad.state)) {
    const localBusinessSchema: Record<string, any> = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: ad.title,
      description: cleanDescription,
      url: ad.url,
      address: {
        '@type': 'PostalAddress',
        ...(ad.city ? { addressLocality: ad.city } : {}),
        ...(ad.state ? { addressRegion: ad.state } : {}),
        addressCountry: 'IN',
      },
      areaServed: {
        '@type': 'Place',
        name: areaServed,
      },
    };
    if (realImages.length > 0) {
      localBusinessSchema.image = realImages;
    }
    return localBusinessSchema;
  }

  // 2. Service listings
  if (SERVICE_CATEGORIES.has(ad.category)) {
    const serviceSchema: Record<string, any> = {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: ad.title,
      description: cleanDescription,
      serviceType: ad.subcategory || ad.category,
      areaServed: {
        '@type': 'Place',
        name: areaServed,
      },
      url: ad.url,
    };
    if (ad.sellerName) {
      serviceSchema.provider = {
        '@type': 'Person',
        name: ad.sellerName,
      };
    }
    if (realImages.length > 0) {
      serviceSchema.image = realImages;
    }
    if (ad.price > 0) {
      serviceSchema.offers = {
        '@type': 'Offer',
        price: ad.price,
        priceCurrency: 'INR',
        availability: availabilityUrl,
        url: ad.url,
      };
    }
    return serviceSchema;
  }

  // 2. Real Estate listings (emit valid RealEstateListing root type rather than standalone root Offer)
  if (ad.category === 'Real Estate') {
    const realEstateSchema: Record<string, any> = {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: ad.title,
      description: cleanDescription,
      datePosted: (ad.createdAt ? new Date(ad.createdAt) : new Date()).toISOString(),
      url: ad.url,
    };
    if (realImages.length > 0) {
      realEstateSchema.image = realImages;
    }
    if (ad.city || ad.state) {
      realEstateSchema.contentLocation = {
        '@type': 'Place',
        name: areaServed,
        address: {
          '@type': 'PostalAddress',
          ...(ad.city ? { addressLocality: ad.city } : {}),
          ...(ad.state ? { addressRegion: ad.state } : {}),
          addressCountry: 'IN',
        },
      };
    }
    if (ad.price > 0) {
      realEstateSchema.offers = {
        '@type': 'Offer',
        price: ad.price,
        priceCurrency: 'INR',
        priceValidUntil: validUntilDate,
        availability: availabilityUrl,
        url: ad.url,
        ...(ad.sellerName
          ? {
              seller: {
                '@type': 'Person',
                name: ad.sellerName,
              },
            }
          : {}),
      };
    }
    return realEstateSchema;
  }

  // 3. Physical Product / Merchandise listings: only emit Product schema when a valid price > 0 is provided
  if (ad.price <= 0) {
    return null;
  }

  const offer: Record<string, any> = {
    '@type': 'Offer',
    price: ad.price,
    priceCurrency: 'INR',
    priceValidUntil: validUntilDate,
    availability: availabilityUrl,
    url: ad.url,
  };

  if (ad.condition) {
    const condLower = ad.condition.toLowerCase();
    if (condLower.includes('new') && !condLower.includes('like new')) {
      offer.itemCondition = 'https://schema.org/NewCondition';
    } else if (condLower.includes('refurbished')) {
      offer.itemCondition = 'https://schema.org/RefurbishedCondition';
    } else {
      offer.itemCondition = 'https://schema.org/UsedCondition';
    }
  }

  if (ad.sellerName) {
    offer.seller = {
      '@type': 'Person',
      name: ad.sellerName,
    };
  }

  const productSchema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: ad.title,
    description: cleanDescription,
    category: ad.subcategory ? `${ad.category} > ${ad.subcategory}` : ad.category,
    offers: offer,
  };

  if (realImages.length > 0) {
    productSchema.image = realImages;
  }

  // Only include brand when an actual brand was provided by the seller
  if (ad.brand && ad.brand.trim().length > 0) {
    productSchema.brand = {
      '@type': 'Brand',
      name: ad.brand.trim(),
    };
  }

  return productSchema;
}

// Generate WebSite schema with search capabilities and rich keywords
export function getWebSiteSchema(baseUrl: string) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${cleanBase}/#website`,
    name: 'NegoBid',
    alternateName: [
      'NegoBid.com',
      'Nego Bid',
      'NegoBid B2B & RFQ Marketplace',
      'NegoBid Business Negotiation Platform',
    ],
    url: `${cleanBase}/`,
    inLanguage: 'en-IN',
    keywords: CORE_SEO_KEYWORDS.join(', '),
    publisher: {
      '@type': 'Organization',
      '@id': `${cleanBase}/#organization`,
      name: 'NegoBid',
      url: `${cleanBase}/`,
      logo: `${cleanBase}/negobid-mark-v2.png`
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${cleanBase}/ads?search={search_term_string}`
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

// Generate structured ItemList schema for browse pages
export function getItemListSchema(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items
      .map(entry => ({
        name: (entry.name || '').trim(),
        url: toAbsoluteSeoUrl(entry.url),
      }))
      .filter((entry): entry is { name: string; url: string } => Boolean(entry.name && entry.url))
      .map((entry, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: entry.name,
        url: entry.url,
      })),
  };
}

// Generate structured Organization schema with Logo & Brand metadata
export function getOrganizationSchema(baseUrl: string) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const logoUrl = `${cleanBase}/negobid-mark-v2.png`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${cleanBase}/#organization`,
    name: 'NegoBid',
    legalName: 'Biraja Infotech Pvt. Ltd.',
    alternateName: ['NegoBid.com', 'Nego Bid', 'NegoBid Marketplace'],
    parentOrganization: {
      '@type': 'Corporation',
      name: 'Biraja Infotech Pvt. Ltd.',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Plot No-N2/38, 2nd Floor, Lane-1, Baramunda',
        addressLocality: 'Bhubaneswar',
        addressRegion: 'Odisha',
        postalCode: '751003',
        addressCountry: 'IN',
      },
    },
    url: `${cleanBase}/`,
    logo: {
      '@type': 'ImageObject',
      '@id': `${cleanBase}/#logo`,
      url: logoUrl,
      contentUrl: logoUrl,
      caption: 'NegoBid Official Logo',
      width: '1024',
      height: '1024',
    },
    image: logoUrl,
    description: "NegoBid is a two-way requirement bidding and business negotiation marketplace. Buyers post RFQs to receive competitive bids, and sellers list verified businesses for inquiries and counter-offers.",
    email: 'support@negobid.com',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Plot No-N2/38, 2nd Floor, Lane-1, Baramunda',
      addressLocality: 'Bhubaneswar',
      addressRegion: 'Odisha',
      postalCode: '751003',
      addressCountry: 'IN'
    },
    knowsAbout: [
      'B2B Requirement Bidding and RFQs',
      'Verified Manufacturers and Wholesalers',
      'Packaging Printing and Raw Materials',
      'Industrial Machinery and Commercial Equipment',
      'Bulk Apparel Textiles and FMCG Wholesale',
      'IT Software and B2B Service Agencies'
    ],
    areaServed: {
      '@type': 'Country',
      name: 'India'
    },
    sameAs: [
      'https://facebook.com/NegoBid',
      'https://instagram.com/NegoBid',
      'https://x.com/NegoBid',
      'https://www.linkedin.com/company/negobid'
    ],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'Customer Support',
        email: 'support@negobid.com',
        url: `${baseUrl}/contact`,
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi']
      }
    ]
  };
}

// Generate FAQPage schema for rich search results
export function getFaqSchema(items: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a
      }
    }))
  };
}

// Ping search engines via IndexNow protocol (Bing, Yandex, Seznam, Naver) + Google WebSub/PubSubHubbub RSS Push
export async function pingSearchEngines(urls: string[], options: { forceProduction?: boolean } = {}) {
  const isDev = process.env.NODE_ENV === 'development';
  const activeBaseUrl = options.forceProduction || !isDev || !BASE_URL.includes('localhost')
    ? PUBLIC_PRODUCTION_URL
    : BASE_URL;

  const key = INDEXNOW_KEY;
  const host = new URL(activeBaseUrl).hostname;

  const fullUrls = Array.from(new Set(urls.map(url => {
    if (url.startsWith('http')) {
      try {
        const u = new URL(url);
        return `${activeBaseUrl}${u.pathname}${u.search}`;
      } catch {
        return url;
      }
    }
    return `${activeBaseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  })));

  if (fullUrls.length === 0) {
    return { success: false, message: 'No URLs provided to ping' };
  }

  const payload = {
    host: host,
    key: key,
    keyLocation: `${activeBaseUrl}/${key}.txt`,
    urlList: fullUrls.slice(0, 10000),
  };

  const results: { endpoint: string; status: number | string; error?: string }[] = [];

  // 1. IndexNow Endpoints (Bing, Yandex, Seznam, Naver, IndexNow Global)
  const indexNowEndpoints = [
    'https://api.indexnow.org/indexnow',
    'https://www.bing.com/indexnow',
    'https://yandex.com/indexnow',
    'https://search.seznam.cz/indexnow',
    'https://searchadvisor.naver.com/indexnow',
  ];

  const indexNowPromises = indexNowEndpoints.map(async (endpoint) => {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(6000),
      });
      results.push({ endpoint, status: res.status });
    } catch (err: any) {
      results.push({ endpoint, status: 'failed', error: err?.message || 'Network error' });
    }
  });

  // 2. Google Official WebSub / PubSubHubbub Hub notification for instant RSS & Sitemap feed crawl
  const webSubPromise = (async () => {
    try {
      const formBody = new URLSearchParams();
      formBody.append('hub.mode', 'publish');
      formBody.append('hub.url', `${activeBaseUrl}/rss.xml`);
      formBody.append('hub.url', `${activeBaseUrl}/sitemap.xml`);

      const res = await fetch('https://pubsubhubbub.appspot.com/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formBody.toString(),
        signal: AbortSignal.timeout(6000),
      });
      results.push({ endpoint: 'https://pubsubhubbub.appspot.com/ (Google WebSub)', status: res.status });
    } catch (err: any) {
      results.push({ endpoint: 'https://pubsubhubbub.appspot.com/ (Google WebSub)', status: 'failed', error: err?.message || 'Network error' });
    }
  })();

  await Promise.allSettled([...indexNowPromises, webSubPromise]);

  return {
    success: results.some(r => r.status === 200 || r.status === 202 || r.status === 204),
    count: fullUrls.length,
    urls: fullUrls.slice(0, 5),
    results
  };
}

// In-memory throttle timestamp for automatic background search engine pinging (every 3 hours)
let lastAutoPingTimestamp = 0;
const AUTO_PING_INTERVAL_MS = 3 * 60 * 60 * 1000; // 3 hours

export function shouldTriggerAutoSeoPing(): boolean {
  const now = Date.now();
  if (now - lastAutoPingTimestamp >= AUTO_PING_INTERVAL_MS) {
    lastAutoPingTimestamp = now;
    return true;
  }
  return false;
}
