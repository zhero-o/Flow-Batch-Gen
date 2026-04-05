/**
 * Flow API Client — reverse-engineered from HAR captures
 *
 * Auth findings:
 *  • batchGenerateImages normally uses reCAPTCHA Enterprise (browser-only).
 *  • BUT: x-browser-validation is stable per Chrome profile and is the ONLY
 *    credential on PATCH /v1/flowWorkflows — so we try batchGenerateImages with
 *    just x-browser-validation and no reCAPTCHA. Falls back to Whisk/ImageFX
 *    (Bearer token) if that fails.
 *
 * Generation strategy:
 *  1. batchGenerateImages  (NARWHAL / Nano Banana Pro, x-browser-validation)
 *  2. runImageFx           (NARWHAL → IMAGEN_3_5, Bearer token)
 *  3. runImageRecipe       (NARWHAL → GEM_PIX,    Bearer token, refs only)
 */

const LABS    = 'https://labs.google'
const SANDBOX = 'https://aisandbox-pa.googleapis.com'
const API_KEY = 'AIzaSyBtrm0o5ab1c-Ec8ZuLcGt3oJAA5VWt3pY'

// ─── Aspect ratio ─────────────────────────────────────────────────────────────

const ASPECT_MAP: Record<string, string> = {
  '16:9': 'IMAGE_ASPECT_RATIO_LANDSCAPE',
  '4:3':  'IMAGE_ASPECT_RATIO_LANDSCAPE',
  '1:1':  'IMAGE_ASPECT_RATIO_SQUARE',
  '3:4':  'IMAGE_ASPECT_RATIO_PORTRAIT',
  '9:16': 'IMAGE_ASPECT_RATIO_PORTRAIT',
}

function toApiRatio(r: string): string {
  return ASPECT_MAP[r] ?? 'IMAGE_ASPECT_RATIO_SQUARE'
}

// ─── Header sets ─────────────────────────────────────────────────────────────

// Headers sent to aisandbox WITHOUT Authorization (native Flow style)
function flowHeaders(browserValidation: string): Record<string, string> {
  return {
    'Content-Type':         'text/plain;charset=UTF-8',
    'Origin':               'https://labs.google',
    'Referer':              'https://labs.google/',
    'User-Agent':           'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
    'x-browser-channel':    'stable',
    'x-browser-copyright':  'Copyright 2026 Google LLC. All Rights reserved.',
    'x-browser-year':       '2026',
    'x-client-data':        'CIy2yQEIpbbJAQipncoBCJ/oygEIk6HLAQiFoM0B',
    'x-browser-validation': browserValidation,
  }
}

// Headers for Whisk/ImageFX endpoints (Bearer token)
const bearerHeaders = (token: string): Record<string, string> => ({
  'Content-Type':  'application/json',
  'Authorization': `Bearer ${token}`,
  'Origin':        'https://labs.google',
  'Referer':       'https://labs.google/',
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function post<T = Record<string, unknown>>(
  url:     string,
  headers: Record<string, string>,
  body:    unknown,
): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body:   JSON.stringify(body),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`[${res.status}] ${t.slice(0, 400)}`)
  }
  return res.json() as Promise<T>
}

function ensureDataUrl(b64?: string): string {
  if (!b64) return ''
  return b64.startsWith('data:') ? b64 : `data:image/png;base64,${b64}`
}

// ─── TRPC (cookie-based) ──────────────────────────────────────────────────────

function unwrapTrpc(d: Record<string, unknown>) {
  const r = d?.result as Record<string, unknown>
  const x = r?.data   as Record<string, unknown>
  const j = x?.json   as Record<string, unknown>
  return (j?.result ?? d) as Record<string, unknown>
}

async function trpc(
  endpoint: string,
  cookie:   string,
  body:     unknown,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${LABS}/fx/api/trpc/${endpoint}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json', cookie },
    body:    JSON.stringify({ json: body }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`[${res.status}] ${t.slice(0, 300)}`)
  }
  const data = await res.json() as Record<string, unknown>
  return unwrapTrpc(data)
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export async function getSession(cookie: string) {
  const res = await fetch(`${LABS}/fx/api/auth/session`, {
    headers: {
      cookie,
      'Referer': 'https://labs.google/fx/tools/flow',
      'Origin':  'https://labs.google',
    },
  })
  if (!res.ok) throw new Error(`Session fetch failed (${res.status})`)
  const data = await res.json() as Record<string, unknown>
  if (data.error === 'ACCESS_TOKEN_REFRESH_NEEDED') {
    throw new Error('Cookie expired — please paste a fresh one')
  }
  const token = data.access_token as string | undefined
  if (!token) throw new Error('No access token — try refreshing your cookie')
  return {
    token,
    expires: data.expires as string,
    user:    data.user as { name: string; email: string },
  }
}

// ─── Credits ─────────────────────────────────────────────────────────────────

export async function getCredits(token: string) {
  const res = await fetch(`${SANDBOX}/v1/credits?key=${API_KEY}`, {
    headers: bearerHeaders(token),
  })
  if (!res.ok) throw new Error(`Credits fetch failed (${res.status})`)
  const d = await res.json() as Record<string, unknown>
  return { credits: d.credits as number, tier: d.userPaygateTier as string }
}

// ─── Workflow (for reference image hosting) ───────────────────────────────────

export async function createWorkflow(cookie: string, name: string): Promise<string> {
  const r = await trpc('media.createOrUpdateWorkflow', cookie, {
    workflowMetadata: { workflowName: name },
  })
  return r.workflowId as string
}

// ─── Reference image pipeline ────────────────────────────────────────────────

export async function captionImage(
  cookie: string, rawBytes: string, category: string, workflowId: string,
): Promise<string> {
  const r = await trpc('backbone.captionImage', cookie, {
    clientContext: { workflowId },
    captionInput:  { candidatesCount: 1, mediaInput: { mediaCategory: category, rawBytes } },
  })
  return (r.candidates as Array<{ output: string }>)[0].output
}

export async function uploadImage(
  cookie: string, rawBytes: string, caption: string, category: string, workflowId: string,
): Promise<string> {
  const r = await trpc('backbone.uploadImage', cookie, {
    clientContext:    { workflowId },
    uploadMediaInput: { mediaCategory: category, rawBytes, caption },
  })
  return r.uploadMediaGenerationId as string
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GeneratedImage {
  base64:            string
  mediaGenerationId: string
  seed:              number
  prompt:            string
  aspectRatio:       string
  workflowId?:       string
}

interface RawWhiskImage {
  encodedImage?:     string
  mediaGenerationId: string
  seed:              number
  prompt:            string
  aspectRatio:       string
}

// ─── Strategy 1: Native Flow batchGenerateImages (NARWHAL, x-browser-validation) ──

async function batchGenerateImages(
  browserValidation: string,
  projectId:         string,
  prompt:            string,
  aspectRatio:       string,
  count:             number,
  imageInputs:       Array<{ caption: string; mediaGenerationId: string; category: string }>,
): Promise<GeneratedImage[]> {
  const sessionId = `;${Date.now()}`
  const batchId   = crypto.randomUUID()

  const clientContext = { projectId, tool: 'PINHOLE', sessionId }

  const requests = Array.from({ length: count }, () => ({
    clientContext,
    imageModelName:   'NARWHAL',
    imageAspectRatio: toApiRatio(aspectRatio),
    structuredPrompt: { parts: [{ text: prompt }] },
    seed:             Math.floor(Math.random() * 999999),
    imageInputs:      imageInputs.map((r) => ({
      caption:    r.caption,
      mediaInput: { mediaCategory: r.category, mediaGenerationId: r.mediaGenerationId },
    })),
  }))

  const data = await post<Record<string, unknown>>(
    `${SANDBOX}/v1/projects/${projectId}/flowMedia:batchGenerateImages`,
    flowHeaders(browserValidation),
    { clientContext, mediaGenerationContext: { batchId }, useNewMedia: true, requests },
  )

  const media = data.media as Array<Record<string, unknown>>

  // fifeUrl → fetch image bytes → base64
  return Promise.all(
    media.map(async (m) => {
      const img     = (m.image as Record<string, unknown>).generatedImage as Record<string, unknown>
      const fifeUrl = img.fifeUrl as string
      const imgRes  = await fetch(fifeUrl)
      if (!imgRes.ok) throw new Error(`Image fetch failed (${imgRes.status})`)
      const buf    = await imgRes.arrayBuffer()
      const base64 = `data:image/png;base64,${Buffer.from(buf).toString('base64')}`
      return {
        base64,
        mediaGenerationId: img.mediaGenerationId as string,
        seed:              img.seed              as number,
        prompt:            img.prompt            as string,
        aspectRatio:       img.aspectRatio       as string,
        workflowId:        m.workflowId          as string,
      }
    })
  )
}

// ─── Strategy 2: ImageFX (NARWHAL → IMAGEN_3_5, Bearer, text-only) ───────────

async function runImageFx(
  token: string, prompt: string, count: number, aspectRatio: string,
): Promise<GeneratedImage[]> {
  async function attempt(model: string) {
    return post<Record<string, unknown>>(
      `${SANDBOX}/v1:runImageFx`,
      bearerHeaders(token),
      {
        userInput:     { candidatesCount: count, prompts: [prompt], seed: Math.floor(Math.random() * 999999) },
        clientContext: { sessionId: `;${Date.now()}`, tool: 'IMAGE_FX' },
        modelInput:    { modelNameType: model },
        aspectRatio:   toApiRatio(aspectRatio),
      },
    )
  }

  let data: Record<string, unknown>
  try   { data = await attempt('NARWHAL')    }
  catch { data = await attempt('IMAGEN_3_5') }

  const panels = data.imagePanels as Array<{ generatedImages: RawWhiskImage[] }>
  return panels[0].generatedImages.map((img) => ({
    base64:            ensureDataUrl(img.encodedImage),
    mediaGenerationId: img.mediaGenerationId,
    seed:              img.seed,
    prompt:            img.prompt,
    aspectRatio:       img.aspectRatio,
  }))
}

// ─── Strategy 3: Whisk recipe (NARWHAL → GEM_PIX, Bearer, with refs) ─────────

async function runImageRecipe(
  token:      string,
  prompt:     string,
  aspectRatio: string,
  workflowId: string,
  refs:       Array<{ caption: string; mediaGenerationId: string; category: string }>,
): Promise<GeneratedImage[]> {
  async function attempt(model: string) {
    return post<Record<string, unknown>>(
      `${SANDBOX}/v1/whisk:runImageRecipe`,
      bearerHeaders(token),
      {
        clientContext:      { workflowId, tool: 'BACKBONE' },
        seed:               Math.floor(Math.random() * 999999),
        imageModelSettings: { imageModel: model, aspectRatio: toApiRatio(aspectRatio) },
        userInstruction:    prompt,
        recipeMediaInputs:  refs.map((r) => ({
          caption:    r.caption,
          mediaInput: { mediaCategory: r.category, mediaGenerationId: r.mediaGenerationId },
        })),
      },
    )
  }

  let data: Record<string, unknown>
  try   { data = await attempt('NARWHAL') }
  catch { data = await attempt('GEM_PIX') }

  const panels = data.imagePanels as Array<{ generatedImages: RawWhiskImage[] }>
  return panels[0].generatedImages.map((img) => ({
    base64:            ensureDataUrl(img.encodedImage),
    mediaGenerationId: img.mediaGenerationId,
    seed:              img.seed,
    prompt:            img.prompt,
    aspectRatio:       img.aspectRatio,
  }))
}

// ─── Public generate function ─────────────────────────────────────────────────

export async function generateImages(opts: {
  token:             string
  cookie:            string
  browserValidation: string
  projectId:         string
  prompt:            string
  aspectRatio:       string
  count:             number
  workflowId?:       string
  references?:       Array<{ caption: string; mediaGenerationId: string; category: string }>
}): Promise<GeneratedImage[]> {
  const { token, browserValidation, projectId, prompt, aspectRatio, count, workflowId, references } = opts
  const hasRefs = !!references?.length

  // Strategy 1: native Flow (NARWHAL) — needs x-browser-validation + projectId from HAR
  if (browserValidation && projectId) {
    try {
      return await batchGenerateImages(
        browserValidation, projectId, prompt, aspectRatio,
        hasRefs ? 1 : count,
        references ?? [],
      )
    } catch (e) {
      console.warn('batchGenerateImages failed, falling back to Whisk/ImageFX:', (e as Error).message)
    }
  }

  // Strategy 2/3: Whisk / ImageFX fallback (Bearer token)
  if (hasRefs && workflowId) {
    return runImageRecipe(token, prompt, aspectRatio, workflowId, references!)
  }
  return runImageFx(token, prompt, count, aspectRatio)
}
