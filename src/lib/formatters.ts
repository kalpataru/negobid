/**
 * Formats a numeric price into Indian currency format (e.g. ₹15,00,000 or Free for 0).
 */
export function formatPrice(price: number | null | undefined): string {
  if (price === null || price === undefined || isNaN(price)) {
    return '₹0'
  }
  if (price === 0) {
    return 'Free'
  }
  return `₹${price.toLocaleString('en-IN')}`
}
