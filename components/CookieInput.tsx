'use client'

import { useState, useEffect } from 'react'
import { SessionUser } from '@/lib/types'

const STORAGE_KEY = 'flow_batch_cookie'

interface Props {
  onCookieSet: (cookie: string, user: SessionUser) => void
  onCookieCleared: () => void
}

export default function CookieInput({ onCookieSet, onCookieCleared }: Props) {
  const [cookie, setCookie] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'valid' | 'error'>('idle')
  const [error, setError] = useState('')
  const [user, setUser] = useState<SessionUser | null>(null)
  const [expanded, setExpanded] = useState(true)

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      setCookie(saved)
      validate(saved)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const validate = async (value: string) => {
    setStatus('loading')
    setError('')
    try {
      const res = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cookie: value }),
      })
      const data = await res.json() as { user?: SessionUser; normalizedCookie?: string; error?: string }
      if (!res.ok || data.error) {
        setStatus('error')
        setError(data.error ?? 'Invalid cookie')
        return
      }
      const normalized = data.normalizedCookie ?? value
      setStatus('valid')
      setUser(data.user!)
      setExpanded(false)
      localStorage.setItem(STORAGE_KEY, normalized)
      onCookieSet(normalized, data.user!)
    } catch {
      setStatus('error')
      setError('Network error — are you online?')
    }
  }

  const disconnect = () => {
    setCookie('')
    setStatus('idle')
    setUser(null)
    setExpanded(true)
    localStorage.removeItem(STORAGE_KEY)
    onCookieCleared()
  }

  const dotColor =
    status === 'valid' ? 'bg-green-400' :
    status === 'loading' ? 'bg-yellow-400 animate-pulse' :
    status === 'error' ? 'bg-red-400' : 'bg-gray-300 dark:bg-gray-600'

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-4">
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

      {status === 'valid' && !expanded && user && (
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{user.name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
          </div>
          <button onClick={disconnect} className="text-xs text-red-400 hover:text-red-600 transition-colors">
            Disconnect
          </button>
        </div>
      )}

      {(status !== 'valid' || expanded) && (
        <div className="flex flex-col gap-2">
          <textarea
            value={cookie}
            onChange={(e) => setCookie(e.target.value)}
            placeholder="Paste your labs.google cookie here (plain string or JSON from a cookie exporter)…"
            className="w-full h-24 text-xs border border-gray-200 dark:border-gray-700 rounded-xl p-3 resize-none font-mono text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button
            onClick={() => validate(cookie)}
            disabled={!cookie.trim() || status === 'loading'}
            className="w-full bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 py-2 rounded-xl text-sm font-medium hover:bg-gray-800 dark:hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {status === 'loading' ? 'Connecting…' : 'Connect'}
          </button>
          <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
            Paste either a plain cookie string or the JSON array from a cookie exporter extension.
          </p>
        </div>
      )}
    </div>
  )
}
