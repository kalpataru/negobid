import { NextRequest, NextResponse } from 'next/server'
import { indianStates } from '@/lib/india-data'

const STATE_ALIASES: Record<string, string> = {
    'nct of delhi': 'Delhi',
    'national capital territory of delhi': 'Delhi',
    'new delhi': 'Delhi',
    'delhi ncr': 'Delhi',
    'orissa': 'Odisha',
    'pondicherry': 'Puducherry',
    'uttaranchal': 'Uttarakhand',
    'jammu & kashmir': 'Jammu and Kashmir',
    'jammu and kashmir': 'Jammu and Kashmir',
    'andaman & nicobar': 'Andaman and Nicobar Islands',
    'andaman & nicobar islands': 'Andaman and Nicobar Islands',
    'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
    'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
    'dnhdd': 'Dadra and Nagar Haveli and Daman and Diu',
}

const CITY_DISPLAY_NORMALIZATION: Record<string, string> = {
    'bangalore': 'Bengaluru',
    'bengaluru': 'Bengaluru',
    'gurgaon': 'Gurugram',
    'gurugram': 'Gurugram',
    'bombay': 'Mumbai',
    'calcutta': 'Kolkata',
    'madras': 'Chennai',
    'poona': 'Pune',
    'allahabad': 'Prayagraj',
    'banaras': 'Varanasi',
    'benares': 'Varanasi',
    'mysore': 'Mysuru',
    'mangalore': 'Mangaluru',
    'trivandrum': 'Thiruvananthapuram',
    'cochin': 'Kochi',
    'calicut': 'Kozhikode',
    'baroda': 'Vadodara',
    'vizag': 'Visakhapatnam',
}

export function matchIndianState(rawState?: string | null, rawCity?: string | null): {
    matchedState: string | null
    normalizedCity: string
} {
    let cleanedCity = (rawCity || '').trim()
    try {
        cleanedCity = decodeURIComponent(cleanedCity)
    } catch {
        // ignore decode error
    }
    const cityKey = cleanedCity.toLowerCase()
    if (CITY_DISPLAY_NORMALIZATION[cityKey]) {
        cleanedCity = CITY_DISPLAY_NORMALIZATION[cityKey]
    }

    const cleanedState = (rawState || '').trim()
    if (cleanedState) {
        const lowerState = cleanedState.toLowerCase()
        if (STATE_ALIASES[lowerState]) {
            return { matchedState: STATE_ALIASES[lowerState], normalizedCity: cleanedCity }
        }

        const directMatch = indianStates.find(
            s =>
                s.name.toLowerCase() === lowerState ||
                lowerState.includes(s.name.toLowerCase()) ||
                s.name.toLowerCase().includes(lowerState)
        )
        if (directMatch) {
            return { matchedState: directMatch.name, normalizedCity: cleanedCity }
        }
    }

    // Fallback: if we have a city name, check which Indian state contains that city or district
    if (cleanedCity) {
        const lowerCity = cleanedCity.toLowerCase()
        for (const st of indianStates) {
            if (st.cities?.some(c => c.toLowerCase() === lowerCity)) {
                return { matchedState: st.name, normalizedCity: cleanedCity }
            }
            for (const d of st.districts || []) {
                if (
                    d.name.toLowerCase() === lowerCity ||
                    d.cities?.some(c => c.toLowerCase() === lowerCity)
                ) {
                    return { matchedState: st.name, normalizedCity: cleanedCity }
                }
            }
        }
    }

    return { matchedState: null, normalizedCity: cleanedCity }
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url)
    const lat = searchParams.get('lat')
    const lon = searchParams.get('lon')

    let detectedState = ''
    let detectedCity = ''
    let detectedLocality = ''
    let detectedFullAddress = ''
    let detectedPincode = ''
    let source: 'gps' | 'ip' | 'edge' = 'ip'

    // 1. If GPS coordinates were provided, reverse-geocode on the server (Nominatim + BigDataCloud in parallel for full street/area/PIN address)
    if (lat && lon && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lon))) {
        source = 'gps'
        const [bdcSettled, nomSettled] = await Promise.allSettled([
            fetch(
                `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`,
                { signal: AbortSignal.timeout(4800) }
            ).then(r => (r.ok ? r.json() : null)),
            fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&format=json&addressdetails=1`,
                {
                    headers: {
                        'User-Agent': 'MyAdsIndia-Marketplace/2.1 (https://myadsindia.com; info@myadsindia.com)',
                        'Accept-Language': 'en',
                    },
                    signal: AbortSignal.timeout(4800),
                }
            ).then(r => (r.ok ? r.json() : null)),
        ])

        if (nomSettled.status === 'fulfilled' && nomSettled.value) {
            const nom = nomSettled.value
            const addr = nom?.address || {}
            detectedState = addr.state || addr.state_district || addr.region || ''
            detectedCity =
                addr.city ||
                addr.town ||
                addr.municipality ||
                addr.city_district ||
                addr.county ||
                ''
            detectedPincode = addr.postcode || ''

            const streetParts = [
                addr.house_number,
                addr.building,
                addr.road || addr.pedestrian || addr.street,
                addr.neighbourhood || addr.residential || addr.quarter,
                addr.suburb || addr.village || addr.hamlet,
            ]
                .map((p: any) => (typeof p === 'string' ? p.trim() : ''))
                .filter(Boolean)

            // Deduplicate case-insensitively and exclude city/state repeats
            const seenLower = new Set<string>()
            if (detectedCity) seenLower.add(detectedCity.toLowerCase())
            if (detectedState) seenLower.add(detectedState.toLowerCase())

            const uniqueStreetParts: string[] = []
            for (const part of streetParts) {
                const key = part.toLowerCase()
                if (!seenLower.has(key)) {
                    seenLower.add(key)
                    uniqueStreetParts.push(part)
                }
            }

            const baseArea = uniqueStreetParts.join(', ')
            detectedLocality = baseArea
                ? detectedPincode
                    ? `${baseArea} - ${detectedPincode}`
                    : baseArea
                : detectedPincode
                ? `PIN ${detectedPincode}`
                : ''

            if (detectedLocality) {
                detectedFullAddress = detectedLocality
            }
        }

        if (bdcSettled.status === 'fulfilled' && bdcSettled.value) {
            const bdc = bdcSettled.value
            detectedState = detectedState || bdc.principalSubdivision || ''
            detectedCity = detectedCity || bdc.city || bdc.locality || ''
            detectedPincode = detectedPincode || bdc.postcode || ''
            if (!detectedLocality) {
                const bdcSub =
                    bdc.locality && bdc.locality !== bdc.city
                        ? bdc.locality
                        : Array.isArray(bdc?.localityInfo?.administrative)
                        ? bdc.localityInfo.administrative
                              .slice(-2)
                              .map((x: any) => x?.name)
                              .filter((n: any) => n && n !== bdc.city && n !== bdc.principalSubdivision)
                              .join(', ')
                        : ''
                detectedLocality = [bdcSub, bdc.postcode ? `PIN ${bdc.postcode}` : '']
                    .filter(Boolean)
                    .join(' - ')
                detectedFullAddress = detectedLocality
            }
        }
    }

    // 2. Check Vercel / Cloudflare Edge Geolocation headers if coordinates weren't supplied or returned empty
    if (!detectedState && !detectedCity) {
        const edgeCity =
            req.headers.get('x-vercel-ip-city') ||
            req.headers.get('cf-ipcity') ||
            ''
        const edgeRegion =
            req.headers.get('x-vercel-ip-country-region') ||
            req.headers.get('cf-region') ||
            ''

        if (edgeCity) {
            source = 'edge'
            detectedCity = edgeCity
            detectedState = edgeRegion
        }
    }

    // 3. IP Geolocation fallback (works on Desktop, Wi-Fi, or when browser GPS permission is blocked/unavailable)
    if (!detectedState || !detectedCity) {
        const forwardedFor = req.headers.get('x-forwarded-for')
        const rawIp = forwardedFor ? forwardedFor.split(',')[0].trim() : req.headers.get('x-real-ip')?.trim() || ''
        const isLocalIp =
            !rawIp ||
            rawIp === '127.0.0.1' ||
            rawIp === '::1' ||
            rawIp.startsWith('192.168.') ||
            rawIp.startsWith('10.') ||
            rawIp.startsWith('172.')

        const ipSegment = isLocalIp ? '' : encodeURIComponent(rawIp)

        // Try ipwho.is first (fast, no rate-limit key required)
        try {
            const ipWhoRes = await fetch(`https://ipwho.is/${ipSegment}`, {
                signal: AbortSignal.timeout(4000),
            })
            if (ipWhoRes.ok) {
                const ipData = await ipWhoRes.json()
                if (ipData && ipData.success !== false) {
                    detectedState = detectedState || ipData.region || ''
                    detectedCity = detectedCity || ipData.city || ''
                    if (!detectedLocality && ipData.postal) {
                        detectedLocality = `${ipData.city || ''} (PIN ${ipData.postal})`.trim()
                    }
                }
            }
        } catch {
            // Try next provider
        }

                // Secondary IP fallback: BigDataCloud client reverse geocode (auto-uses caller IP when no lat/lon passed)
        if (!detectedState || !detectedCity || !detectedLocality) {
            try {
                const bdcIpRes = await fetch(
                    'https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en',
                    { signal: AbortSignal.timeout(4000) }
                )
                if (bdcIpRes.ok) {
                    const bdcIp = await bdcIpRes.json()
                    detectedState = detectedState || bdcIp.principalSubdivision || ''
                    detectedCity = detectedCity || bdcIp.city || bdcIp.locality || ''
                    detectedPincode = detectedPincode || bdcIp.postcode || ''
                    if (!detectedLocality && bdcIp.locality && bdcIp.locality !== bdcIp.city) {
                        detectedLocality = bdcIp.locality
                    }
                }
            } catch {
                // ignore
            }
        }
    }

    const { matchedState, normalizedCity } = matchIndianState(detectedState, detectedCity)

    const finalState = matchedState || detectedState || ''
    const finalCity = normalizedCity || detectedCity || ''

    // Build clean, non-repeating full address (Street / Area + City + State + PIN)
    const strippedArea = detectedLocality
        .replace(/\s*-\s*(?:PIN\s*)?\d{6}\s*$/i, '')
        .replace(/\(PIN\s*\d{6}\)/i, '')
        .trim()
    const rawAddressParts = [strippedArea, finalCity, finalState].filter(Boolean)
    const uniqueAddrParts: string[] = []
    for (const part of rawAddressParts) {
        const cleanPart = part.trim()
        if (!cleanPart) continue
        const lower = cleanPart.toLowerCase()
        const alreadyPresent = uniqueAddrParts.some(
            existing => existing.toLowerCase() === lower || existing.toLowerCase().includes(lower)
        )
        if (!alreadyPresent) {
            uniqueAddrParts.push(cleanPart)
        }
    }
    const cleanPin = (detectedPincode || '').replace(/\D/g, '').slice(0, 6)
    const assembledFullAddress =
        uniqueAddrParts.length > 0
            ? cleanPin
                ? `${uniqueAddrParts.join(', ')} - ${cleanPin}`
                : uniqueAddrParts.join(', ')
            : ''

    const finalLocality = detectedLocality || assembledFullAddress || finalCity || ''

    return NextResponse.json({
        success: Boolean(finalState || finalCity),
        state: finalState,
        matchedState: matchedState || null,
        city: finalCity,
        locality: finalLocality,
        fullAddress: assembledFullAddress || finalLocality,
        pincode: cleanPin,
        source,
    })
}
