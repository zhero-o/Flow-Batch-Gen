import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/google-api'
import { normalizeCookie } from '@/lib/parse-cookie'

export async function POST(req: NextRequest) {
  const body = await req.json() as { cookie?: string }
  const raw = body.cookie?.trim()
  if (!raw) {
    return NextResponse.json({ error: 'Cookie is required' }, { status: 400 })
  }
  try {
    const cookie = normalizeCookie(raw)
    const session = await getSession(cookie)
    return NextResponse.json({ ...session, normalizedCookie: cookie })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 401 })
  }
}
