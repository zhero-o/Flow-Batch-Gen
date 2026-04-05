'use client'

import { useState, useRef } from 'react'
import JSZip from 'jszip'

import CookieInput from '@/components/CookieInput'
import GenerationSettings from '@/components/GenerationSettings'
import ReferencePanel from '@/components/ReferencePanel'
import PromptList from '@/components/PromptList'
import ResultsGrid from '@/components/ResultsGrid'
import ThemeToggle from '@/components/ThemeToggle'
import FAQ from '@/components/FAQ'

import {
  BatchConfig,
  FlowSession,
  GeneratedImage,
  PromptItem,
  PromptResult,
  ReferenceImage,
} from '@/lib/types'

export default function Home() {
  const [session, setSession]     = useState<FlowSession | null>(null)
  const [references, setReferences] = useState<ReferenceImage[]>([])
  const [workflowId, setWorkflowId] = useState<string | null>(null)
  const [prompts, setPrompts]     = useState<PromptItem[]>([{ id: crypto.randomUUID(), prompt: '' }])
  const [config, setConfig]       = useState<BatchConfig>({
    aspectRatio: '16:9',
    count: 4,
    style: '',
  })
  const [results, setResults]         = useState<PromptResult[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const cancelRef = useRef(false)

  const readyRefs    = references.filter((r) => r.status === 'ready')
  const hasReferences = readyRefs.length > 0
  const validPrompts  = prompts.filter((p) => p.prompt.trim())

  const handleCookieSet = (s: FlowSession) => {
    setSession(s)
  }

  const handleCookieCleared = () => {
    setSession(null)
    setReferences([])
    setWorkflowId(null)
    setResults([])
  }

  const handleGenerate = async () => {
    if (!validPrompts.length || !session) return
    cancelRef.current = false
    setIsGenerating(true)

    const initial: PromptResult[] = validPrompts.map((p) => ({
      promptId: p.id,
      prompt:   p.prompt,
      status:   'pending',
      images:   [],
    }))
    setResults(initial)

    const refPayload = readyRefs.map((r) => ({
      caption:           r.caption!,
      mediaGenerationId: r.mediaGenerationId!,
      category:          r.category,
    }))

    for (const item of validPrompts) {
      if (cancelRef.current) break

      setResults((prev) =>
        prev.map((r) => (r.promptId === item.id ? { ...r, status: 'generating' } : r))
      )

      try {
        const finalPrompt = config.style.trim()
          ? `${item.prompt}, ${config.style.trim()}`
          : item.prompt

        const res = await fetch('/api/generate', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cookie:            session.cookie,
            browserValidation: session.browserValidation,
            projectId:         session.projectId,
            prompt:            finalPrompt,
            count:             hasReferences ? 1 : config.count,
            aspectRatio:       config.aspectRatio,
            references:        refPayload.length > 0 ? refPayload : undefined,
            workflowId:        workflowId ?? undefined,
          }),
        })

        const data = await res.json() as {
          images?: Array<{ base64: string; mediaGenerationId: string; seed: number; prompt: string }>
          error?: string
        }

        if (!res.ok || data.error) {
          setResults((prev) =>
            prev.map((r) =>
              r.promptId === item.id ? { ...r, status: 'error', error: data.error } : r
            )
          )
        } else {
          const images: GeneratedImage[] = (data.images ?? []).map((img) => ({
            promptId: item.id,
            prompt: item.prompt,
            base64: img.base64,
            mediaGenerationId: img.mediaGenerationId,
            seed: img.seed,
          }))
          setResults((prev) =>
            prev.map((r) =>
              r.promptId === item.id ? { ...r, status: 'done', images } : r
            )
          )
        }
      } catch {
        setResults((prev) =>
          prev.map((r) =>
            r.promptId === item.id ? { ...r, status: 'error', error: 'Network error' } : r
          )
        )
      }
    }

    setIsGenerating(false)
  }

  const handleDownloadZip = async () => {
    const allImages = results.flatMap((r) => r.images)
    if (!allImages.length) return
    const zip = new JSZip()
    allImages.forEach((img, i) => {
      const b64 = img.base64.replace(/^data:\w+\/\w+;base64,/, '')
      zip.file(
        `image_${String(i + 1).padStart(3, '0')}_${img.mediaGenerationId.slice(0, 8)}.png`,
        b64,
        { base64: true }
      )
    })
    const blob = await zip.generateAsync({ type: 'blob' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `flow-batch-${Date.now()}.zip`
    a.click()
    URL.revokeObjectURL(url)
  }

  const totalImages = results.reduce((sum, r) => sum + r.images.length, 0)
  const doneCount   = results.filter((r) => r.status === 'done').length
  const canGenerate = !isGenerating && !!session && validPrompts.length > 0

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-5 py-3.5 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <span className="font-semibold text-gray-900 dark:text-gray-100">Flow Batch Gen</span>
        </div>
        <div className="flex items-center gap-2">
          {session?.user && (
            <>
              <div className="w-1.5 h-1.5 bg-green-400 rounded-full" />
              <span className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">{session.user.email}</span>
            </>
          )}
          <ThemeToggle />
        </div>
      </header>

      {/* ── Hero / intro ────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-5 py-6 text-center">
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">
          Batch AI Image Generator for Google Flow
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xl mx-auto">
          Generate dozens of AI images at once using Google Flow&apos;s Nano Banana Pro model. Add your prompts, pick a style, and download everything in one click.
        </p>
      </div>

      {/* ── Tool ────────────────────────────────────────────────────────── */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 py-5 flex flex-col lg:flex-row gap-5">
        {/* Sidebar */}
        <aside className="w-full lg:w-72 xl:w-80 shrink-0 flex flex-col gap-4">
          <CookieInput onCookieSet={handleCookieSet} onCookieCleared={handleCookieCleared} />
          <ReferencePanel
            cookie={session?.cookie ?? ''}
            references={references}
            setReferences={setReferences}
            onWorkflowId={(id) => setWorkflowId(id)}
          />
          <GenerationSettings config={config} onChange={setConfig} hasReference={hasReferences} />
        </aside>

        {/* Main */}
        <main className="flex-1 flex flex-col gap-4 min-w-0">
          <PromptList prompts={prompts} onChange={setPrompts} disabled={isGenerating} />

          {/* Action bar */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleGenerate}
              disabled={!canGenerate}
              className="flex-1 min-w-[140px] bg-blue-600 text-white py-3 px-5 rounded-xl font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm"
            >
              {isGenerating
                ? `Generating ${doneCount} / ${validPrompts.length}…`
                : `Generate ${validPrompts.length} prompt${validPrompts.length !== 1 ? 's' : ''}`}
            </button>

            {isGenerating && (
              <button
                onClick={() => { cancelRef.current = true }}
                className="px-4 py-3 border border-red-200 dark:border-red-800 text-red-500 rounded-xl text-sm hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                Cancel
              </button>
            )}

            {totalImages > 0 && !isGenerating && (
              <button
                onClick={handleDownloadZip}
                className="px-4 py-3 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-xl text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors flex items-center gap-1.5"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download ZIP ({totalImages})
              </button>
            )}
          </div>

          {/* Results */}
          {results.length > 0 && (
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-4">
              <ResultsGrid results={results} />
            </div>
          )}

          {/* Empty state */}
          {results.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-2xl flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-gray-300 dark:text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3 9.75h.375a.375.375 0 01.375.375v.375" />
                </svg>
              </div>
              <p className="text-sm text-gray-400 dark:text-gray-500">Your generated images will appear here.</p>
              <p className="text-xs text-gray-300 dark:text-gray-600 mt-1">
                {!session ? 'Connect your account to get started.' : 'Add prompts and hit Generate.'}
              </p>
            </div>
          )}
        </main>
      </div>

      {/* ── FAQ ─────────────────────────────────────────────────────────── */}
      <div className="border-t border-gray-100 dark:border-gray-800">
        <FAQ />
      </div>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-gray-100 dark:border-gray-800 py-6 text-center">
        <p className="text-xs text-gray-400 dark:text-gray-500">
          Flow Batch Gen — Free batch AI image generation tool powered by Google Flow&apos;s Nano Banana Pro model.
        </p>
      </footer>
    </div>
  )
}
