'use client'

import { useRef } from 'react'
import { ReferenceImage } from '@/lib/types'

interface Props {
  cookie: string
  references: ReferenceImage[]
  setReferences: React.Dispatch<React.SetStateAction<ReferenceImage[]>>
  onWorkflowId: (id: string) => void
}

export default function ReferencePanel({ cookie, references, setReferences, onWorkflowId }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null)

  const handleFile = async (file: File) => {
    const id = crypto.randomUUID()
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })

    setReferences((prev) => [
      ...prev,
      { id, name: file.name, base64, category: 'MEDIA_CATEGORY_SUBJECT', status: 'uploading' },
    ])

    try {
      const res = await fetch('/api/upload-reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cookie, base64, category: 'MEDIA_CATEGORY_SUBJECT' }),
      })
      const data = await res.json() as {
        mediaGenerationId?: string; caption?: string; workflowId?: string; error?: string
      }
      if (!res.ok || data.error) {
        setReferences((prev) => prev.map((r) => r.id === id ? { ...r, status: 'error', error: data.error } : r))
      } else {
        setReferences((prev) =>
          prev.map((r) =>
            r.id === id ? { ...r, status: 'ready', mediaGenerationId: data.mediaGenerationId, caption: data.caption } : r
          )
        )
        if (data.workflowId) onWorkflowId(data.workflowId)
      }
    } catch {
      setReferences((prev) => prev.map((r) => r.id === id ? { ...r, status: 'error', error: 'Upload failed' } : r))
    }
  }

  const remove = (id: string) => setReferences((prev) => prev.filter((r) => r.id !== id))

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-4">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
          Subject Image <span className="text-gray-400 dark:text-gray-500 font-normal text-xs">optional</span>
        </h2>
        {references.length > 0 && (
          <button onClick={() => setReferences([])} className="text-xs text-gray-400 hover:text-red-400 transition-colors">
            Clear
          </button>
        )}
      </div>
      <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">Reference image applied to all prompts.</p>

      {!cookie ? (
        <p className="text-xs text-gray-400 dark:text-gray-500">Connect your account first.</p>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            {references.map((ref) => (
              <div key={ref.id} className="relative group w-16 h-16">
                <img
                  src={ref.base64}
                  alt={ref.name}
                  className={`w-16 h-16 object-cover rounded-xl border-2 transition-all ${
                    ref.status === 'ready' ? 'border-green-400' :
                    ref.status === 'error' ? 'border-red-400' :
                    'border-gray-200 dark:border-gray-700 opacity-60'
                  }`}
                />
                {ref.status === 'uploading' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-xl">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                {ref.status === 'error' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-red-500/20 rounded-xl">
                    <span className="text-red-600 text-xs font-bold">!</span>
                  </div>
                )}
                <button
                  onClick={() => remove(ref.id)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-gray-800 text-white rounded-full text-xs hidden group-hover:flex items-center justify-center hover:bg-red-500 transition-colors"
                >×</button>
              </div>
            ))}

            {references.length === 0 && (
              <button
                onClick={() => inputRef.current?.click()}
                className="w-16 h-16 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl flex flex-col items-center justify-center text-gray-300 dark:text-gray-600 hover:border-blue-400 hover:text-blue-400 transition-colors"
              >
                <svg className="w-5 h-5 mb-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span className="text-xs">Add</span>
              </button>
            )}
          </div>

          {references.length > 0 && references[0].status !== 'uploading' && (
            <button onClick={() => inputRef.current?.click()} className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-left transition-colors">
              Replace image
            </button>
          )}

          <input
            type="file" accept="image/*" className="hidden" ref={inputRef}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) { setReferences([]); handleFile(file) }
              e.target.value = ''
            }}
          />

          {references.some((r) => r.status === 'ready') && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/30 rounded-xl px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
              With a subject image, <strong>1 image</strong> is generated per prompt.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
