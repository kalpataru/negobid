export const DEFAULT_CUSTOM_FOOTER_CODE = ''

export function stripLegacyTrackersFromCustomCode(raw: string | null | undefined): string {
  if (!raw) return ''
  // Remove any legacy third-party counter snippets so only clean, consent-compliant scripts run
  if (/5059086|s10\.|\bsstatic1\.|_Hasync/i.test(raw)) {
    return ''
  }
  return raw
}
