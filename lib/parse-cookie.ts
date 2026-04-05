/**
 * Cookie / credential parsing utilities.
 *
 * Cookie inputs (for getSession / Bearer token):
 *  1. Plain cookie string  →  "name=value; name2=value2"
 *  2. Cookie-exporter JSON →  [{ name, value, domain, ... }]
 *
 * HAR inputs (for x-browser-validation + projectId only):
 *  3. HAR file  →  { log: { entries: [...] } }
 *
 * NOTE: Chrome always strips Cookie headers from HAR exports.
 * The HAR is only used to extract x-browser-validation and projectId.
 * The cookie must be supplied separately via a cookie exporter.
 */

interface CookieEntry { name: string; value: string }

export interface ParsedCredentials {
  cookieString:      string
  browserValidation: string
  projectId:         string
}

export interface HARCredentials {
  browserValidation: string
  projectId:         string
}

// ─── Cookie parser (plain string or JSON array) ───────────────────────────────

export function parseCredentials(input: string): ParsedCredentials {
  const trimmed = input.trim()

  if (trimmed.startsWith('[')) {
    let entries: CookieEntry[]
    try {
      entries = JSON.parse(trimmed) as CookieEntry[]
    } catch {
      throw new Error('Cookie JSON array could not be parsed — check the format.')
    }
    return { cookieString: cookieEntriesToString(entries), browserValidation: '', projectId: '' }
  }

  // Plain cookie string (name=value; ...)
  return { cookieString: trimmed, browserValidation: '', projectId: '' }
}

// Kept for backward compat
export function normalizeCookie(input: string): string {
  return parseCredentials(input).cookieString
}

// ─── HAR parser (extracts x-browser-validation + projectId only) ──────────────

export function parseHAR(input: string): HARCredentials {
  let har: Record<string, unknown>
  try {
    har = JSON.parse(input.trim())
  } catch {
    throw new Error('HAR file could not be parsed — make sure you exported it from Chrome DevTools.')
  }

  const log     = har?.log as Record<string, unknown> | undefined
  const entries = log?.entries as Array<Record<string, unknown>> | undefined
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('No network entries found in HAR — export the HAR while on labs.google/fx/tools/flow.')
  }

  let browserValidation = ''
  let projectId         = ''

  for (const entry of entries) {
    const req     = entry.request as Record<string, unknown>
    const url     = (req?.url as string) ?? ''
    const headers = (req?.headers as Array<{ name: string; value: string }>) ?? []

    if (!browserValidation) {
      const h = headers.find((h) => h.name === 'x-browser-validation')
      if (h?.value) browserValidation = h.value
    }

    if (!projectId && url.includes('batchGenerateImages')) {
      const match = url.match(/\/projects\/([^/]+)\/flowMedia/)
      if (match) projectId = match[1]
    }

    // Also try to get projectId from flowWorkflows URL as fallback
    if (!projectId && url.includes('flowWorkflows')) {
      const match = url.match(/referer.*\/project\/([a-f0-9-]{36})/i)
        ?? url.match(/\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/)
      if (match) projectId = match[1]
    }

    if (browserValidation && projectId) break
  }

  // Try extracting projectId from referer headers if not found in URL
  if (!projectId) {
    for (const entry of entries) {
      const headers = ((entry.request as Record<string, unknown>)?.headers as Array<{ name: string; value: string }>) ?? []
      const referer = headers.find((h) => h.name.toLowerCase() === 'referer')?.value ?? ''
      const match   = referer.match(/\/project\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/)
      if (match) { projectId = match[1]; break }
    }
  }

  if (!browserValidation) {
    throw new Error('x-browser-validation not found in HAR — make sure you captured a request to aisandbox-pa.googleapis.com while using Flow.')
  }

  return { browserValidation, projectId }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function cookieEntriesToString(entries: CookieEntry[]): string {
  return entries
    .filter((e) => e.name && e.value !== undefined)
    .map((e) => `${e.name}=${e.value}`)
    .join('; ')
}
