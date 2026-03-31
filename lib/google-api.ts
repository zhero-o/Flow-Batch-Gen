const LABS = 'https://labs.google'
const SANDBOX = 'https://aisandbox-pa.googleapis.com'

// Map Flow's 5 display ratios to the 3 API enum values
const ASPECT_RATIO_MAP: Record<string, string> = {
  '16:9': 'IMAGE_ASPECT_RATIO_LANDSCAPE',
  '4:3':  'IMAGE_ASPECT_RATIO_LANDSCAPE',
  '1:1':  'IMAGE_ASPECT_RATIO_SQUARE',
  '3:4':  'IMAGE_ASPECT_RATIO_PORTRAIT',
  '9:16': 'IMAGE_ASPECT_RATIO_PORTRAIT',
}

function toApiRatio(ratio: string): string {
  return ASPECT_RATIO_MAP[ratio] ?? ratio
}

function ensureDataUrl(b64: string): string {
  return b64.startsWith('data:') ? b64 : `data:image/png;base64,${b64}`
}

// Headers required by Google's sandbox API
const SANDBOX_BASE_HEADERS = {
  'Referer': 'https://labs.google/',
  'Origin': 'https://labs.google',
}

// Unwrap tRPC response envelope
function unwrap(data: Record<string, unknown>) {
  const nested = data?.result as Record<string, unknown>
  const d = nested?.data as Record<string, unknown>
  const json = d?.json as Record<string, unknown>
  const result = json?.result
  return (result ?? data) as Record<string, unknown>
}

async function post(url: string, headers: Record<string, string>, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`[${res.status}] ${text.slice(0, 300)}`)
  }
  return res.json() as Promise<Record<string, unknown>>
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export async function getSession(cookie: string) {
  const res = await fetch(`${LABS}/fx/api/auth/session`, {
    headers: {
      cookie,
      'Referer': 'https://labs.google/fx/tools/flow',
      'Origin': 'https://labs.google',
    },
  })
  if (!res.ok) throw new Error(`Session fetch failed (${res.status})`)
  const data = await res.json() as Record<string, unknown>
  if (data.error === 'ACCESS_TOKEN_REFRESH_NEEDED') {
    throw new Error('Cookie expired — please paste a fresh one')
  }
  const token = data.access_token as string | undefined
  if (!token) {
    throw new Error('Could not retrieve access token — try refreshing your cookie')
  }
  const user = data.user as { name: string; email: string }
  return {
    token,
    expires: data.expires as string,
    user,
  }
}

// ─── Workflow ─────────────────────────────────────────────────────────────────

export async function createWorkflow(cookie: string, name: string) {
  const data = await post(
    `${LABS}/fx/api/trpc/media.createOrUpdateWorkflow`,
    { cookie },
    { json: { workflowMetadata: { workflowName: name } } },
  )
  const result = unwrap(data)
  return result.workflowId as string
}

// ─── Reference images ────────────────────────────────────────────────────────

export async function captionImage(
  cookie: string,
  rawBytes: string,
  category: string,
  workflowId: string,
) {
  const data = await post(
    `${LABS}/fx/api/trpc/backbone.captionImage`,
    { cookie },
    {
      json: {
        clientContext: { workflowId },
        captionInput: {
          candidatesCount: 1,
          mediaInput: { mediaCategory: category, rawBytes },
        },
      },
    },
  )
  const result = unwrap(data)
  const candidates = result.candidates as Array<{ output: string }>
  return candidates[0].output
}

export async function uploadImage(
  cookie: string,
  rawBytes: string,
  caption: string,
  category: string,
  workflowId: string,
) {
  const data = await post(
    `${LABS}/fx/api/trpc/backbone.uploadImage`,
    { cookie },
    {
      json: {
        clientContext: { workflowId },
        uploadMediaInput: { mediaCategory: category, rawBytes, caption },
      },
    },
  )
  const result = unwrap(data)
  return result.uploadMediaGenerationId as string
}

// ─── Image generation ────────────────────────────────────────────────────────

interface RawImage {
  encodedImage: string
  mediaGenerationId: string
  seed: number
  prompt: string
  aspectRatio: string
}

export async function generateImageFx(
  token: string,
  prompt: string,
  count: number,
  aspectRatio: string,
  seed = 0,
): Promise<RawImage[]> {
  const data = await post(
    `${SANDBOX}/v1:runImageFx`,
    { Authorization: `Bearer ${token}`, ...SANDBOX_BASE_HEADERS },
    {
      userInput: { candidatesCount: count, prompts: [prompt], seed },
      clientContext: { sessionId: `;${Date.now()}`, tool: 'IMAGE_FX' },
      modelInput: { modelNameType: 'IMAGEN_3_5' },
      aspectRatio: toApiRatio(aspectRatio),
    },
  )
  const panels = data.imagePanels as Array<{ generatedImages: RawImage[] }>
  return panels[0].generatedImages.map((img) => ({
    ...img,
    encodedImage: ensureDataUrl(img.encodedImage),
  }))
}

export async function generateImageWithReferences(
  token: string,
  prompt: string,
  aspectRatio: string,
  workflowId: string,
  references: Array<{ caption: string; mediaGenerationId: string; category: string }>,
  seed = 0,
): Promise<RawImage[]> {
  const data = await post(
    `${SANDBOX}/v1/whisk:runImageRecipe`,
    { Authorization: `Bearer ${token}`, ...SANDBOX_BASE_HEADERS },
    {
      clientContext: { workflowId, tool: 'BACKBONE' },
      seed,
      imageModelSettings: { imageModel: 'GEM_PIX', aspectRatio: toApiRatio(aspectRatio) },
      userInstruction: prompt,
      recipeMediaInputs: references.map((ref) => ({
        caption: ref.caption,
        mediaInput: {
          mediaCategory: ref.category,
          mediaGenerationId: ref.mediaGenerationId,
        },
      })),
    },
  )
  const panels = data.imagePanels as Array<{ generatedImages: RawImage[] }>
  return panels[0].generatedImages.map((img) => ({
    ...img,
    encodedImage: ensureDataUrl(img.encodedImage),
  }))
}
