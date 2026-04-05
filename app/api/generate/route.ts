import { NextRequest, NextResponse } from 'next/server'
import { getSession, generateImages } from '@/lib/google-api'

interface Reference {
  caption:           string
  mediaGenerationId: string
  category:          string
}

export async function POST(req: NextRequest) {
  const body = await req.json() as {
    cookie?:            string
    browserValidation?: string
    projectId?:         string
    prompt?:            string
    count?:             number
    aspectRatio?:       string
    references?:        Reference[]
    workflowId?:        string
  }

  const {
    cookie: rawCookie,
    browserValidation = '',
    projectId = '',
    prompt,
    count,
    aspectRatio,
    references,
    workflowId,
  } = body

  if (!rawCookie?.trim()) return NextResponse.json({ error: 'Cookie required' }, { status: 400 })
  if (!prompt?.trim())    return NextResponse.json({ error: 'Prompt required' },  { status: 400 })

  try {
    const cookie    = rawCookie.trim()
    const { token } = await getSession(cookie)

    const images = await generateImages({
      token,
      cookie,
      browserValidation,
      projectId,
      prompt,
      aspectRatio:  aspectRatio ?? '1:1',
      count:        count ?? 4,
      workflowId:   workflowId ?? undefined,
      references:   references?.length ? references : undefined,
    })

    return NextResponse.json({ images })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 })
  }
}
