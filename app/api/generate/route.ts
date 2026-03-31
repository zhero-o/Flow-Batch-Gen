import { NextRequest, NextResponse } from 'next/server'
import { getSession, generateImageFx, generateImageWithReferences } from '@/lib/google-api'
import { normalizeCookie } from '@/lib/parse-cookie'

interface Reference {
  caption: string
  mediaGenerationId: string
  category: string
}

export async function POST(req: NextRequest) {
  const body = await req.json() as {
    cookie?: string
    prompt?: string
    count?: number
    aspectRatio?: string
    seed?: number
    references?: Reference[]
    workflowId?: string
  }

  const { cookie: rawCookie, prompt, count, aspectRatio, seed, references, workflowId } = body

  if (!rawCookie?.trim()) return NextResponse.json({ error: 'Cookie required' }, { status: 400 })
  if (!prompt?.trim()) return NextResponse.json({ error: 'Prompt required' }, { status: 400 })

  try {
    const cookie = normalizeCookie(rawCookie)
    const { token } = await getSession(cookie)
    const ratio = aspectRatio ?? 'IMAGE_ASPECT_RATIO_LANDSCAPE'
    const s = seed ?? 0

    let rawImages
    if (references && references.length > 0 && workflowId) {
      rawImages = await generateImageWithReferences(token, prompt, ratio, workflowId, references, s)
    } else {
      rawImages = await generateImageFx(token, prompt, count ?? 4, ratio, s)
    }

    const images = rawImages.map((img) => ({
      base64: img.encodedImage,
      mediaGenerationId: img.mediaGenerationId,
      seed: img.seed,
      prompt: img.prompt,
      aspectRatio: img.aspectRatio,
    }))

    return NextResponse.json({ images })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 })
  }
}
