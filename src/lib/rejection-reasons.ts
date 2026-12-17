export type AdRejectionPresetCode =
    | 'ADD_IMAGE'
    | 'BAD_IMAGE'
    | 'BAD_TEXT'
    | 'SHORT_TEXT'
    | 'WRONG_CATEGORY_OR_PRICE'
    | 'DUPLICATE_AD'
    | 'POLICY_VIOLATION'
    | 'CUSTOM'

export interface AdRejectionPreset {
    code: AdRejectionPresetCode
    icon: string
    shortLabel: string
    label: string
    defaultMessage: string
}

export const AD_REJECTION_PRESETS: AdRejectionPreset[] = [
    {
        code: 'ADD_IMAGE',
        icon: '📸',
        shortLabel: 'Add Image',
        label: 'Add Real Photos',
        defaultMessage:
            'Please upload at least 1–3 clear, real photos of the actual item, property, or service so buyers can trust your listing, then resubmit.',
    },
    {
        code: 'BAD_IMAGE',
        icon: '🖼️',
        shortLabel: 'Bad Image',
        label: 'Unclear / Blurry / Watermarked Image',
        defaultMessage:
            'Your uploaded photo is blurry, low quality, screenshot-based, irrelevant, or contains watermarks/phone text. Please upload clear original photos and repost.',
    },
    {
        code: 'BAD_TEXT',
        icon: '✍️',
        shortLabel: 'Bad Text',
        label: 'Unclear / Misleading Title or Text',
        defaultMessage:
            'Your title or description contains unclear, spammy, or misleading text. Please rewrite with clear, accurate, honest details and resubmit your ad.',
    },
    {
        code: 'SHORT_TEXT',
        icon: '📏',
        shortLabel: 'Short Text',
        label: 'Description Too Short / Missing Details',
        defaultMessage:
            'Your ad description is too short. Please add complete specifications, condition, key features, and genuine details before reposting.',
    },
    {
        code: 'WRONG_CATEGORY_OR_PRICE',
        icon: '🏷️',
        shortLabel: 'Category / Price',
        label: 'Incorrect Category, Location, or Price',
        defaultMessage:
            'Please choose the accurate category, genuine city/state location, and realistic price for your listing, then resubmit for approval.',
    },
    {
        code: 'DUPLICATE_AD',
        icon: '📑',
        shortLabel: 'Duplicate Ad',
        label: 'Duplicate Listing',
        defaultMessage:
            'You already have a similar listing on MyAdsIndia. Please edit or renew your existing ad instead of posting duplicate copies.',
    },
    {
        code: 'POLICY_VIOLATION',
        icon: '🚫',
        shortLabel: 'Policy Issue',
        label: 'Marketplace Policy / Prohibited Content',
        defaultMessage:
            'This listing includes restricted claims or content not permitted under MyAdsIndia community guidelines. Please remove restricted items/claims and repost if eligible.',
    },
    {
        code: 'CUSTOM',
        icon: '✏️',
        shortLabel: 'Custom Reason',
        label: 'Moderator Feedback',
        defaultMessage: '',
    },
]

export interface AdRejectionInput {
    code?: string | null
    label?: string | null
    message?: string | null
}

export interface ResolvedAdRejection {
    code: AdRejectionPresetCode
    label: string
    message: string
}

export function resolveRejectionReason(input?: AdRejectionInput | null): ResolvedAdRejection {
    const rawCode = (input?.code || '').trim().toUpperCase() as AdRejectionPresetCode
    const matchedPreset = AD_REJECTION_PRESETS.find(p => p.code === rawCode)

    const code: AdRejectionPresetCode = matchedPreset ? matchedPreset.code : 'CUSTOM'
    const customLabel = (input?.label || '').trim()
    const customMsg = (input?.message || '').trim()

    const label =
        customLabel ||
        (matchedPreset && matchedPreset.code !== 'CUSTOM' ? matchedPreset.label : 'Listing Correction Needed')

    const message =
        customMsg ||
        (matchedPreset && matchedPreset.defaultMessage
            ? matchedPreset.defaultMessage
            : 'Please review your ad photos, title, and description to ensure clear, genuine details, then edit and resubmit your listing.')

    return {
        code,
        label,
        message,
    }
}
