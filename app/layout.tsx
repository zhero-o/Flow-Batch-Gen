import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Flow Batch Gen — Bulk AI Image Generator for Google Flow',
  description:
    'Generate hundreds of AI images at once using Google Flow\'s Imagen 3 model. Batch multiple prompts, apply reference images and global styles, then download everything as a ZIP. Free to use.',
  keywords: [
    'batch AI image generator',
    'Google Flow image generation',
    'bulk AI images',
    'Imagen 3 batch',
    'AI image batch tool',
    'generate multiple AI images',
    'Google Flow batch prompts',
    'AI art batch generator',
    'bulk image generation tool',
    'Google Imagen batch',
  ],
  openGraph: {
    title: 'Flow Batch Gen — Bulk AI Image Generator for Google Flow',
    description:
      'Batch generate AI images using Google Flow\'s Imagen 3 model. Add dozens of prompts, apply a global style, and download all results as a ZIP.',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Flow Batch Gen — Bulk AI Image Generator for Google Flow',
    description:
      'Batch generate AI images with Google Flow. Add prompts, set a style, download everything as ZIP.',
  },
  robots: { index: true, follow: true },
  alternates: { canonical: '/' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Prevent flash of wrong theme */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})()`,
          }}
        />
      </head>
      <body className="bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors">
        {children}
      </body>
    </html>
  )
}
