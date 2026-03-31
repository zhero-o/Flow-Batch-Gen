interface CookieEntry {
  name: string
  value: string
}

/**
 * Accepts either:
 *   - A plain cookie string: "name=value; name2=value2"
 *   - A JSON array from cookie exporter extensions: [{ name, value, ... }]
 *
 * Always returns a plain "name=value; name2=value2" string.
 */
export function normalizeCookie(input: string): string {
  const trimmed = input.trim()

  if (trimmed.startsWith('[')) {
    try {
      const entries = JSON.parse(trimmed) as CookieEntry[]
      return entries
        .filter((e) => e.name && e.value !== undefined)
        .map((e) => `${e.name}=${e.value}`)
        .join('; ')
    } catch {
      throw new Error('Cookie looks like JSON but could not be parsed — check the format.')
    }
  }

  // Already a plain cookie string
  return trimmed
}
