'use client'

import { useState, useEffect, useRef } from 'react'
import { parseCredentials, parseHAR } from '@/lib/parse-cookie'
import { FlowSession, SessionUser } from '@/lib/types'

const STORAGE_KEY = 'flow_batch_session'

interface Props {
  onCookieSet:     (session: FlowSession) => void
  onCookieCleared: () => void
}

export default function CookieInput({ onCookieSet, onCookieCleared }: Props) {
  const [cookieInput, setCookieInput] = useState('')
  const [harInfo, setHarInfo]         = useState<{ browserValidation: string; projectId: string; filename: string } | null>(null)
  const [status, setStatus]           = useState<'idle' | 'loading' | 'valid' | 'error'>('idle')
  const [error, setError]             = useState('')
  const [user, setUser]               = useState<SessionUser | null>(null)
  const [expanded, setExpanded]       = useState(true)
  const harRef = useRef<HTMLInputElement>(null)

  // Restore saved session on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return
    try {
      const parsed = JSON.parse(saved) as FlowSession
      if (parsed.cookie) {
        setCookieInput(parsed.cookie)
        if (parsed.browserValidation) {
          setHarInfo({ browserValidation: parsed.browserValidation, projectId: parsed.projectId, filename: 'saved' })
        }
        connect(parsed.cookie, parsed.browserValidation, parsed.projectId)
      }
    } catch {
      setCookieInput(saved)
      connect(saved, '', '')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleHARFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = (e.target?.result as string) ?? ''
      try {
        const { browserValidation, projectId } = parseHAR(text)
        setHarInfo({ browserValidation, projectId, filename: file.name })
        setError('')
      } catch (err) {
        setError((err as Error).message)
      }
    }
    reader.readAsText(file, 'utf-8')
  }

  const connect = async (rawCookie: string, browserValidation: string, projectId: string) => {
    setStatus('loading')
    setError('')

    let cookieString = ''
    try {
      const creds = parseCredentials(rawCookie)
      cookieString = creds.cookieString
    } catch (e) {
      setStatus('error')
      setError((e as Error).message)
      return
    }

    try {
      const res = await fetch('/api/session', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ cookie: cookieString }),
      })
      const data = await res.json() as { user?: SessionUser; error?: string }
      if (!res.ok || data.error) {
        setStatus('error')
        setError(data.error ?? 'Invalid cookie')
        return
      }

      const session: FlowSession = {
        cookie: cookieString,
        browserValidation,
        projectId,
        user: data.user!,
      }

      setStatus('valid')
      setUser(session.user)
      setExpanded(false)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
      onCookieSet(session)
    } catch {
      setStatus('error')
      setError('Network error — are you online?')
    }
  }

  const handleConnect = () => {
    connect(cookieInput, harInfo?.browserValidation ?? '', harInfo?.projectId ?? '')
  }

  const disconnect = () => {
    setCookieInput('')
    setHarInfo(null)
    setStatus('idle')
    setUser(null)
    setExpanded(true)
    localStorage.removeItem(STORAGE_KEY)
    onCookieCleared()
  }

  const dotColor =
    status === 'valid'   ? 'bg-green-400' :
    status === 'loading' ? 'bg-yellow-400 animate-pulse' :
    status === 'error'   ? 'bg-red-400'   : 'bg-gray-300 dark:bg-gray-600'

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-4">

      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${dotColor}`} />
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Google Account</h2>
        </div>
        {status === 'valid' && (
          <button onClick={() => setExpanded(!expanded)} className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            {expanded ? 'Hide' : 'Change'}
          </button>
        )}
      </div>

      {/* Connected state */}
      {status === 'valid' && !expanded && user && (
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{user.name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
            {harInfo && harInfo.filename !== 'saved' && (
              <p className="text-xs text-green-600 dark:text-green-400 mt-0.5">⚡ Nano Banana Pro unlocked</p>
            )}
          </div>
          <button onClick={disconnect} className="text-xs text-red-400 hover:text-red-600 transition-colors">
            Disconnect
          </button>
        </div>
      )}

      {/* Form */}
      {(status !== 'valid' || expanded) && (
        <div className="flex flex-col gap-3">

          {/* ── Step 1: Cookie ─────────────────────────────────────────── */}
          <div>
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5 block">
              Step 1 — Paste your cookie
            </label>
            <textarea
              value={cookieInput}
              onChange={(e) => setCookieInput(e.target.value)}
              placeholder="Paste JSON from a cookie exporter, or a plain cookie string…"
              className="w-full h-20 text-xs border border-gray-200 dark:border-gray-700 rounded-xl p-3 resize-none font-mono text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Use a cookie exporter extension on <span className="font-mono">labs.google</span> and paste the result here.
            </p>
          </div>

          {/* ── Step 2: HAR (optional) ─────────────────────────────────── */}
          <div>
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5 block">
              Step 2 — Upload HAR file{' '}
              <span className="font-normal text-gray-400 dark:text-gray-500">(optional — unlocks fastest model)</span>
            </label>

            {harInfo ? (
              <div className="flex items-center justify-between bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/40 rounded-xl px-3 py-2">
                <div>
                  <p className="text-xs font-medium text-green-700 dark:text-green-400">⚡ HAR loaded — Nano Banana Pro ready</p>
                  <p className="text-xs text-green-600/70 dark:text-green-500/70 font-mono truncate max-w-[180px]">{harInfo.filename}</p>
                </div>
                <button
                  onClick={() => setHarInfo(null)}
                  className="text-xs text-green-500 hover:text-red-500 transition-colors ml-2 shrink-0"
                >
                  Remove
                </button>
              </div>
            ) : (
              <button
                onClick={() => harRef.current?.click()}
                disabled={status === 'loading'}
                className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 rounded-xl py-2.5 text-xs text-gray-400 dark:text-gray-500 hover:text-blue-500 dark:hover:text-blue-400 transition-colors disabled:opacity-40"
              >
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1M12 12V4m0 0l-3 3m3-3l3 3" />
                </svg>
                Upload .har file from Chrome DevTools
              </button>
            )}

            <input
              ref={harRef}
              type="file"
              accept=".har,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleHARFile(file)
                e.target.value = ''
              }}
            />

            {!harInfo && (
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                In Chrome on labs.google, open DevTools → Network → export HAR. Enables native Flow NARWHAL model.
              </p>
            )}
          </div>

          {/* Error */}
          {error && <p className="text-xs text-red-500">{error}</p>}

          {/* Connect button */}
          <button
            onClick={handleConnect}
            disabled={!cookieInput.trim() || status === 'loading'}
            className="w-full bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 py-2 rounded-xl text-sm font-medium hover:bg-gray-800 dark:hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {status === 'loading' ? 'Connecting…' : 'Connect'}
          </button>

        </div>
      )}
    </div>
  )
}
