import { NextRequest, NextResponse } from 'next/server'
import { createWorkflow, captionImage, uploadImage } from '@/lib/google-api'
import { normalizeCookie } from '@/lib/parse-cookie'

// In-memory workflow cache — survives warm Vercel invocations, resets on cold start (fine)
const workflowCache = new Map<string, string>()

export async function POST(req: NextRequest) {
  const body = await req.json() as {
    cookie?: string
    base64?: string
    category?: string
  }
  const { cookie: rawCookie, base64, category } = body

  if (!rawCookie?.trim()) return NextResponse.json({ error: 'Cookie required' }, { status: 400 })
  if (!base64?.trim()) return NextResponse.json({ error: 'Image data required' }, { status: 400 })
  if (!category) return NextResponse.json({ error: 'Category required' }, { status: 400 })

  try {
    const cookie = normalizeCookie(rawCookie)
    const cacheKey = cookie.slice(0, 30)
    let workflowId = workflowCache.get(cacheKey)
    if (!workflowId) {
      workflowId = await createWorkflow(cookie, `FlowBatch-${Date.now()}`)
      workflowCache.set(cacheKey, workflowId)
    }

    const caption = await captionImage(cookie, base64, category, workflowId)
    const mediaGenerationId = await uploadImage(cookie, base64, caption, category, workflowId)

    return NextResponse.json({ mediaGenerationId, caption, workflowId })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 })
  }
}
