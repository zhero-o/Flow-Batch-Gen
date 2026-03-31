'use client'

import { useState } from 'react'
import { PromptResult, GeneratedImage } from '@/lib/types'

function Lightbox({ img, onClose }: { img: GeneratedImage; onClose: () => void }) {
  const download = () => {
    const b64 = img.base64.replace(/^data:\w+\/\w+;base64,/, '')
    const bytes = atob(b64)
    const arr = new Uint8Array(bytes.length)
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i)
    const blob = new Blob([arr], { type: 'image/png' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${img.mediaGenerationId.slice(0, 12)}.png`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between w-full max-w-3xl mb-3"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-white/60 text-xs line-clamp-1 flex-1 mr-4">{img.prompt}</p>
        <div className="flex items-center gap-2">
          <button
            onClick={download}
            className="flex items-center gap-1.5 bg-white text-gray-900 text-xs font-medium px-4 py-2 rounded-xl hover:bg-gray-100 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download
          </button>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors text-lg"
          >×</button>
        </div>
      </div>
      <div onClick={(e) => e.stopPropagation()}>
        <img
          src={img.base64}
          alt={img.prompt}
          className="max-w-full max-h-[80vh] rounded-2xl object-contain shadow-2xl"
        />
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: PromptResult['status'] }) {
  const styles: Record<PromptResult['status'], string> = {
    pending:    'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400',
    generating: 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 animate-pulse',
    done:       'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400',
    error:      'bg-red-50 dark:bg-red-900/30 text-red-500 dark:text-red-400',
  }
  const labels: Record<PromptResult['status'], string> = {
    pending: 'Pending', generating: 'Generating…', done: 'Done', error: 'Error',
  }
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${styles[status]}`}>
      {labels[status]}
    </span>
  )
}

export default function ResultsGrid({ results }: { results: PromptResult[] }) {
  const [preview, setPreview] = useState<GeneratedImage | null>(null)

  return (
    <>
      <div className="flex flex-col gap-6">
        {results.map((result) => (
          <div key={result.promptId}>
            <div className="flex items-start justify-between gap-3 mb-3">
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-snug line-clamp-2 flex-1">{result.prompt}</p>
              <StatusBadge status={result.status} />
            </div>

            {result.status === 'generating' && result.images.length === 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="aspect-square bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
                ))}
              </div>
            )}

            {result.images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {result.images.map((img) => (
                  <button
                    key={img.mediaGenerationId}
                    onClick={() => setPreview(img)}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <img
                      src={img.base64}
                      alt={img.prompt}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors rounded-xl flex items-center justify-center">
                      <svg
                        className="w-7 h-7 text-white opacity-0 group-hover:opacity-100 drop-shadow transition-opacity"
                        fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
                      </svg>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {result.status === 'error' && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/30 rounded-xl px-4 py-3 text-sm text-red-600 dark:text-red-400">
                {result.error ?? 'Generation failed'}
              </div>
            )}
          </div>
        ))}
      </div>

      {preview && <Lightbox img={preview} onClose={() => setPreview(null)} />}
    </>
  )
}
