'use client'

import { PromptItem } from '@/lib/types'

interface Props {
  prompts: PromptItem[]
  onChange: React.Dispatch<React.SetStateAction<PromptItem[]>>
  disabled: boolean
}

export default function PromptList({ prompts, onChange, disabled }: Props) {
  const add = () => onChange((prev) => [...prev, { id: crypto.randomUUID(), prompt: '' }])

  const update = (id: string, value: string) =>
    onChange((prev) => prev.map((p) => (p.id === id ? { ...p, prompt: value } : p)))

  const remove = (id: string) => onChange((prev) => prev.filter((p) => p.id !== id))

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>, id: string) => {
    const text = e.clipboardData.getData('text')
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
    if (lines.length <= 1) return
    e.preventDefault()
    onChange((prev) => {
      const idx = prev.findIndex((p) => p.id === id)
      const newItems: PromptItem[] = lines.map((line) => ({ id: crypto.randomUUID(), prompt: line }))
      const next = [...prev]
      if (!prev[idx].prompt.trim()) {
        next.splice(idx, 1, ...newItems)
      } else {
        next.splice(idx + 1, 0, ...newItems)
      }
      return next
    })
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
          Prompts{' '}
          <span className="text-gray-400 dark:text-gray-500 font-normal text-xs">
            {prompts.filter((p) => p.prompt.trim()).length} ready
          </span>
        </h2>
        <button
          onClick={() => onChange([{ id: crypto.randomUUID(), prompt: '' }])}
          className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
        >
          Clear all
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {prompts.map((item, i) => (
          <div key={item.id} className="flex gap-2 items-start">
            <span className="text-xs text-gray-300 dark:text-gray-600 mt-2.5 w-5 shrink-0 text-right select-none">{i + 1}</span>
            <textarea
              value={item.prompt}
              onChange={(e) => update(item.id, e.target.value)}
              onPaste={(e) => handlePaste(e, item.id)}
              disabled={disabled}
              rows={2}
              placeholder="Describe the image you want to generate…"
              className="flex-1 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 placeholder-gray-300 dark:placeholder-gray-600 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:text-gray-400 transition-all"
            />
            {prompts.length > 1 && (
              <button
                onClick={() => remove(item.id)}
                disabled={disabled}
                className="mt-2 text-gray-300 dark:text-gray-600 hover:text-red-400 disabled:opacity-30 transition-colors text-lg leading-none"
              >×</button>
            )}
          </div>
        ))}
      </div>

      <button
        onClick={add}
        disabled={disabled}
        className="mt-3 w-full py-2 border border-dashed border-gray-200 dark:border-gray-700 rounded-xl text-sm text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        + Add prompt
      </button>

      <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
        Tip: paste multiple lines at once to create a prompt per line.
      </p>
    </div>
  )
}
