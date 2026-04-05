export type AspectRatio = '16:9' | '4:3' | '1:1' | '3:4' | '9:16'

export type ReferenceCategory = 'MEDIA_CATEGORY_SUBJECT'

export type ReferenceStatus = 'uploading' | 'ready' | 'error'

export interface ReferenceImage {
  id: string
  name: string
  base64: string
  category: ReferenceCategory
  status: ReferenceStatus
  mediaGenerationId?: string
  caption?: string
  error?: string
}

export interface PromptItem {
  id: string
  prompt: string
}

export interface BatchConfig {
  aspectRatio: AspectRatio
  count: number // 1–4, only applies when no references
  style: string // optional global style applied to all prompts
}

export interface GeneratedImage {
  promptId: string
  prompt: string
  base64: string
  mediaGenerationId: string
  seed: number
}

export interface PromptResult {
  promptId: string
  prompt: string
  status: 'pending' | 'generating' | 'done' | 'error'
  images: GeneratedImage[]
  error?: string
}

export interface SessionUser {
  name: string
  email: string
}

export interface FlowSession {
  cookie:            string
  browserValidation: string   // x-browser-validation header from HAR
  projectId:         string   // Flow project UUID from HAR
  user:              SessionUser
}
