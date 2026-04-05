'use client'

import { useState } from 'react'

const FAQS = [
  {
    q: 'What is Flow Batch Gen?',
    a: 'Flow Batch Gen is a free web tool that lets you generate multiple AI images at once using Google Flow\'s Nano Banana Pro model. Instead of creating images one prompt at a time, you can queue dozens of prompts together, apply a consistent style across all of them, and download every result in a single ZIP file — saving hours of manual work.',
  },
  {
    q: 'How do I connect my Google account?',
    a: 'Visit Google Flow at labs.google/fx/tools/flow and sign in with your Google account. Once you\'re in, install a browser cookie exporter extension, export the cookies for labs.google, and paste the exported data into the connection field on this page. Your session is saved locally in your browser so you won\'t need to reconnect every time.',
  },
  {
    q: 'Is my session data stored on any server?',
    a: 'No. Your session credentials are stored only in your own browser\'s local storage and are never logged, stored, or shared on any external server. Each image generation request is processed in real time and the resulting images are returned directly to your browser.',
  },
  {
    q: 'What is the Style field and how does it work?',
    a: 'The Style field lets you define a visual aesthetic that is automatically appended to every prompt in your batch. For example, entering "cinematic film still, 35mm" means every image you generate will carry that look — without you having to type it into each prompt individually. Leave it blank to let each prompt stand on its own.',
  },
  {
    q: 'Can I use a reference image?',
    a: 'Yes. Upload a Subject reference image — a photo of a person, object, or character — and the AI will use it as visual guidance across all prompts in the batch. Reference images are optional; you can generate images with text prompts alone if you prefer.',
  },
  {
    q: 'What aspect ratios are supported?',
    a: 'Flow Batch Gen supports five aspect ratios matching those available in Google Flow: 16:9 (widescreen landscape), 4:3 (standard landscape), 1:1 (square), 3:4 (standard portrait), and 9:16 (vertical / mobile-first). Select your ratio once and it applies to the entire batch.',
  },
  {
    q: 'How many images can I generate per prompt?',
    a: 'You can generate 1, 2, 3, or 4 images per prompt when using text-only mode. When a subject reference image is active, one image is generated per prompt. There is no limit on the number of prompts you can batch together.',
  },
  {
    q: 'How do I batch multiple prompts at once?',
    a: 'Type prompts into individual cards using the + Add Prompt button, or paste a list of prompts directly — one per line — into any prompt field. The tool automatically splits pasted text into separate prompt cards, so you can go from zero to 50 prompts in seconds.',
  },
  {
    q: 'How do I preview and download my images?',
    a: 'Click any generated image to open a full-size preview. From the preview panel you can download that single image. To save everything at once, click the Download ZIP button in the action bar — all generated images across all prompts are packaged into a single ZIP file and downloaded to your device.',
  },
  {
    q: 'My connection expired — what should I do?',
    a: 'Google session cookies have a limited lifespan (typically a few hours to a few days). If you see a connection or authentication error, simply re-export a fresh cookie from labs.google using your cookie exporter extension, paste it into the connection field, and click Connect again.',
  },
  {
    q: 'What AI model powers the image generation?',
    a: 'Flow Batch Gen uses Google\'s Nano Banana Pro model — Google\'s latest and most capable image generation model, the same one that powers Google Flow. It produces highly detailed, photorealistic, and artistic images from natural language prompts, and supports reference image guidance for consistent subjects across a batch.',
  },
  {
    q: 'Is Flow Batch Gen free to use?',
    a: 'Yes, Flow Batch Gen is completely free. All you need is a Google account with access to Google Flow (labs.google). There are no subscriptions, credits, or paywalls.',
  },
]

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
}

function Item({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-gray-100 dark:border-gray-800 last:border-0">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-4 py-4 text-left text-sm font-medium text-gray-800 dark:text-gray-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
      >
        <span>{q}</span>
        <svg
          className={`w-4 h-4 shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <p className="pb-4 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{a}</p>
      )}
    </div>
  )
}

export default function FAQ() {
  return (
    <section aria-labelledby="faq-heading" className="max-w-3xl mx-auto px-4 py-12">
      {/* JSON-LD structured data for Google rich results */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />

      <div className="text-center mb-8">
        <h2 id="faq-heading" className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          Frequently Asked Questions
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Everything you need to know about batch AI image generation with Google Flow.
        </p>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm px-6">
        {FAQS.map((faq) => (
          <Item key={faq.q} {...faq} />
        ))}
      </div>
    </section>
  )
}
