import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/google-api'

export async function POST(req: NextRequest) {
  const body = await req.json() as { cookie?: string }
  const cookie = body.cookie?.trim()
  if (!cookie) {
    return NextResponse.json({ error: 'Cookie is required' }, { status: 400 })
  }
  try {
    const session = await getSession(cookie)
    return NextResponse.json(session)
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 401 })
  }
}
