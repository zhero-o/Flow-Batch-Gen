'use client'

import { BatchConfig, AspectRatio } from '@/lib/types'

interface Props {
  config: BatchConfig
  onChange: (config: BatchConfig) => void
  hasReference: boolean
}

const ASPECT_RATIOS: { value: AspectRatio; label: string; w: number; h: number }[] = [
  { value: '16:9', label: '16:9', w: 16, h: 9 },
  { value: '4:3',  label: '4:3',  w: 4,  h: 3 },
  { value: '1:1',  label: '1:1',  w: 1,  h: 1 },
  { value: '3:4',  label: '3:4',  w: 3,  h: 4 },
  { value: '9:16', label: '9:16', w: 9,  h: 16 },
]

function RatioIcon({ w, h, active }: { w: number; h: number; active: boolean }) {
  const scale = Math.min(20 / w, 20 / h)
  const bw = Math.round(w * scale)
  const bh = Math.round(h * scale)
  return (
    <span
      className={`inline-block rounded-sm border-2 mb-1 ${active ? 'border-white' : 'border-gray-400 dark:border-gray-500'}`}
      style={{ width: bw, height: bh }}
    />
  )
}

export default function GenerationSettings({ config, onChange, hasReference }: Props) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-4 flex flex-col gap-4">
      <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Settings</h2>

      {/* Style */}
      <div>
        <label className="text-xs text-gray-500 dark:text-gray-400 mb-1.5 block">
          Style <span className="text-gray-400 dark:text-gray-500">(optional, applied to all prompts)</span>
        </label>
        <input
          type="text"
          value={config.style}
          onChange={(e) => onChange({ ...config, style: e.target.value })}
          placeholder="e.g. watercolor, cinematic, Studio Ghibli…"
          className="w-full border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Aspect Ratio */}
      <div>
        <label className="text-xs text-gray-500 dark:text-gray-400 mb-2 block">Aspect ratio</label>
        <div className="grid grid-cols-5 gap-1.5">
          {ASPECT_RATIOS.map((ar) => {
            const active = config.aspectRatio === ar.value
            return (
              <button
                key={ar.value}
                onClick={() => onChange({ ...config, aspectRatio: ar.value })}
                className={`py-2 px-1 rounded-xl text-xs font-medium border transition-all flex flex-col items-center ${
                  active
                    ? 'bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900 border-gray-800 dark:border-gray-200'
                    : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-100 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <RatioIcon w={ar.w} h={ar.h} active={active} />
                {ar.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Images per prompt */}
      <div>
        <label className="text-xs text-gray-500 dark:text-gray-400 mb-2 block">
          Images per prompt
          {hasReference && (
            <span className="ml-1 text-amber-500 dark:text-amber-400">(fixed at 1 with subject image)</span>
          )}
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              onClick={() => onChange({ ...config, count: n })}
              disabled={hasReference}
              className={`py-2 rounded-xl text-xs font-semibold border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                config.count === n
                  ? 'bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900 border-gray-800 dark:border-gray-200'
                  : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-100 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              x{n}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
